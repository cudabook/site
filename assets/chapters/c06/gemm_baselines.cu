#include <cuda_runtime.h>

#include <algorithm>
#include <cmath>
#include <cstddef>
#include <exception>
#include <iomanip>
#include <iostream>
#include <limits>
#include <stdexcept>
#include <string>
#include <vector>

namespace {

constexpr int kBlock = 16;
constexpr int kTile = 32;
constexpr int kSamples = 7;
constexpr float kAbsTolerance = 1.0e-5f;
constexpr float kRelTolerance = 1.0e-5f;

void checkCuda(cudaError_t status, const char* expression, int line) {
    if (status != cudaSuccess) {
        throw std::runtime_error(
            std::string(expression) + " at line " + std::to_string(line) +
            ": " + cudaGetErrorString(status));
    }
}

#define CUDA_CHECK(expression) checkCuda((expression), #expression, __LINE__)

__global__ void gemmNaive(
    const float* __restrict__ a,
    const float* __restrict__ b,
    float* __restrict__ c,
    int m,
    int n,
    int k) {
    const int row = static_cast<int>(blockIdx.y) * blockDim.y + threadIdx.y;
    const int col = static_cast<int>(blockIdx.x) * blockDim.x + threadIdx.x;
    if (row >= m || col >= n) {
        return;
    }

    float sum = 0.0f;
    for (int inner = 0; inner < k; ++inner) {
        const std::size_t aIndex = static_cast<std::size_t>(row) * k + inner;
        const std::size_t bIndex = static_cast<std::size_t>(inner) * n + col;
        sum = fmaf(a[aIndex], b[bIndex], sum);
    }
    c[static_cast<std::size_t>(row) * n + col] = sum;
}

__global__ void gemmRegister2x2(
    const float* __restrict__ a,
    const float* __restrict__ b,
    float* __restrict__ c,
    int m,
    int n,
    int k) {
    const int row0 = static_cast<int>(blockIdx.y) * kTile + 2 * threadIdx.y;
    const int col0 = static_cast<int>(blockIdx.x) * kTile + 2 * threadIdx.x;
    float c00 = 0.0f;
    float c01 = 0.0f;
    float c10 = 0.0f;
    float c11 = 0.0f;

    for (int inner = 0; inner < k; ++inner) {
        const float a0 = row0 < m
            ? a[static_cast<std::size_t>(row0) * k + inner]
            : 0.0f;
        const float a1 = row0 + 1 < m
            ? a[static_cast<std::size_t>(row0 + 1) * k + inner]
            : 0.0f;
        const float b0 = col0 < n
            ? b[static_cast<std::size_t>(inner) * n + col0]
            : 0.0f;
        const float b1 = col0 + 1 < n
            ? b[static_cast<std::size_t>(inner) * n + col0 + 1]
            : 0.0f;
        c00 = fmaf(a0, b0, c00);
        c01 = fmaf(a0, b1, c01);
        c10 = fmaf(a1, b0, c10);
        c11 = fmaf(a1, b1, c11);
    }

    if (row0 < m && col0 < n) {
        c[static_cast<std::size_t>(row0) * n + col0] = c00;
    }
    if (row0 < m && col0 + 1 < n) {
        c[static_cast<std::size_t>(row0) * n + col0 + 1] = c01;
    }
    if (row0 + 1 < m && col0 < n) {
        c[static_cast<std::size_t>(row0 + 1) * n + col0] = c10;
    }
    if (row0 + 1 < m && col0 + 1 < n) {
        c[static_cast<std::size_t>(row0 + 1) * n + col0 + 1] = c11;
    }
}

__global__ void gemmShared32(
    const float* __restrict__ a,
    const float* __restrict__ b,
    float* __restrict__ c,
    int m,
    int n,
    int k) {
    __shared__ float aTile[kTile][kTile];
    __shared__ float bTile[kTile][kTile];

    const int row0 = static_cast<int>(blockIdx.y) * kTile + 2 * threadIdx.y;
    const int col0 = static_cast<int>(blockIdx.x) * kTile + 2 * threadIdx.x;
    const int thread = threadIdx.y * blockDim.x + threadIdx.x;
    const int threadCount = blockDim.x * blockDim.y;
    float c00 = 0.0f;
    float c01 = 0.0f;
    float c10 = 0.0f;
    float c11 = 0.0f;

    for (int tileBase = 0; tileBase < k; tileBase += kTile) {
        for (int index = thread; index < kTile * kTile; index += threadCount) {
            const int tileRow = index / kTile;
            const int tileCol = index % kTile;
            const int globalRow = static_cast<int>(blockIdx.y) * kTile + tileRow;
            const int globalCol = static_cast<int>(blockIdx.x) * kTile + tileCol;
            const int globalACol = tileBase + tileCol;
            const int globalBRow = tileBase + tileRow;

            aTile[tileRow][tileCol] =
                globalRow < m && globalACol < k
                    ? a[static_cast<std::size_t>(globalRow) * k + globalACol]
                    : 0.0f;
            bTile[tileRow][tileCol] =
                globalBRow < k && globalCol < n
                    ? b[static_cast<std::size_t>(globalBRow) * n + globalCol]
                    : 0.0f;
        }
        __syncthreads();

        for (int inner = 0; inner < kTile; ++inner) {
            const float a0 = aTile[2 * threadIdx.y][inner];
            const float a1 = aTile[2 * threadIdx.y + 1][inner];
            const float b0 = bTile[inner][2 * threadIdx.x];
            const float b1 = bTile[inner][2 * threadIdx.x + 1];
            c00 = fmaf(a0, b0, c00);
            c01 = fmaf(a0, b1, c01);
            c10 = fmaf(a1, b0, c10);
            c11 = fmaf(a1, b1, c11);
        }
        __syncthreads();
    }

    if (row0 < m && col0 < n) {
        c[static_cast<std::size_t>(row0) * n + col0] = c00;
    }
    if (row0 < m && col0 + 1 < n) {
        c[static_cast<std::size_t>(row0) * n + col0 + 1] = c01;
    }
    if (row0 + 1 < m && col0 < n) {
        c[static_cast<std::size_t>(row0 + 1) * n + col0] = c10;
    }
    if (row0 + 1 < m && col0 + 1 < n) {
        c[static_cast<std::size_t>(row0 + 1) * n + col0 + 1] = c11;
    }
}

using Launcher = void (*)(
    const float*, const float*, float*, int, int, int, cudaStream_t);

void launchNaive(
    const float* a, const float* b, float* c, int m, int n, int k,
    cudaStream_t stream) {
    const dim3 block(kBlock, kBlock);
    const dim3 grid(
        static_cast<unsigned int>(n / kBlock + (n % kBlock != 0)),
        static_cast<unsigned int>(m / kBlock + (m % kBlock != 0)));
    gemmNaive<<<grid, block, 0, stream>>>(a, b, c, m, n, k);
    CUDA_CHECK(cudaGetLastError());
}

void launchRegister2x2(
    const float* a, const float* b, float* c, int m, int n, int k,
    cudaStream_t stream) {
    const dim3 block(kBlock, kBlock);
    const dim3 grid(
        static_cast<unsigned int>(n / kTile + (n % kTile != 0)),
        static_cast<unsigned int>(m / kTile + (m % kTile != 0)));
    gemmRegister2x2<<<grid, block, 0, stream>>>(a, b, c, m, n, k);
    CUDA_CHECK(cudaGetLastError());
}

void launchShared32(
    const float* a, const float* b, float* c, int m, int n, int k,
    cudaStream_t stream) {
    const dim3 block(kBlock, kBlock);
    const dim3 grid(
        static_cast<unsigned int>(n / kTile + (n % kTile != 0)),
        static_cast<unsigned int>(m / kTile + (m % kTile != 0)));
    gemmShared32<<<grid, block, 0, stream>>>(a, b, c, m, n, k);
    CUDA_CHECK(cudaGetLastError());
}

struct Variant {
    const char* name;
    Launcher launch;
};

constexpr Variant kVariants[] = {
    {"naive", launchNaive},
    {"register_tiling", launchRegister2x2},
    {"shared_memory", launchShared32},
};

std::size_t checkedElements(int rows, int cols) {
    const auto r = static_cast<std::size_t>(rows);
    const auto c = static_cast<std::size_t>(cols);
    if (c != 0 && r > std::numeric_limits<std::size_t>::max() / c) {
        throw std::overflow_error("matrix element count overflows size_t");
    }
    return r * c;
}

void makeInputs(std::vector<float>& a, std::vector<float>& b) {
    for (std::size_t i = 0; i < a.size(); ++i) {
        const int value = static_cast<int>((i * 17 + 3) % 101) - 50;
        a[i] = static_cast<float>(value) / 64.0f;
    }
    for (std::size_t i = 0; i < b.size(); ++i) {
        const int value = static_cast<int>((i * 29 + 11) % 97) - 48;
        b[i] = static_cast<float>(value) / 64.0f;
    }
}

std::vector<float> referenceGemm(
    const std::vector<float>& a,
    const std::vector<float>& b,
    int m,
    int n,
    int k) {
    std::vector<float> c(checkedElements(m, n), 0.0f);
    for (int row = 0; row < m; ++row) {
        for (int col = 0; col < n; ++col) {
            float sum = 0.0f;
            for (int inner = 0; inner < k; ++inner) {
                sum = std::fma(
                    a[static_cast<std::size_t>(row) * k + inner],
                    b[static_cast<std::size_t>(inner) * n + col],
                    sum);
            }
            c[static_cast<std::size_t>(row) * n + col] = sum;
        }
    }
    return c;
}

void compareResults(
    const std::vector<float>& expected,
    const std::vector<float>& actual,
    const char* name,
    int m,
    int n,
    int k) {
    float maxAbs = 0.0f;
    float maxRel = 0.0f;
    for (std::size_t i = 0; i < expected.size(); ++i) {
        const float error = std::fabs(actual[i] - expected[i]);
        const float scale = std::fabs(expected[i]);
        const float relative = error / std::max(scale, 1.0e-30f);
        maxAbs = std::max(maxAbs, error);
        maxRel = std::max(maxRel, relative);
        if (!std::isfinite(actual[i]) ||
            error > kAbsTolerance + kRelTolerance * scale) {
            throw std::runtime_error(
                std::string(name) + " failed at C[" +
                std::to_string(i / static_cast<std::size_t>(n)) + "," +
                std::to_string(i % static_cast<std::size_t>(n)) +
                "] for shape " + std::to_string(m) + "x" +
                std::to_string(n) + "x" + std::to_string(k));
        }
    }
    std::cout << name << ",pass,max_abs=" << maxAbs
              << ",max_rel=" << maxRel;
}

float median(std::vector<float> values) {
    std::sort(values.begin(), values.end());
    return values[values.size() / 2];
}

void runVariant(
    const Variant& variant,
    const float* dA,
    const float* dB,
    float* dC,
    int m,
    int n,
    int k,
    int repeats,
    cudaStream_t stream,
    const std::vector<float>& expected) {
    for (int i = 0; i < 5; ++i) {
        variant.launch(dA, dB, dC, m, n, k, stream);
    }
    CUDA_CHECK(cudaStreamSynchronize(stream));

    cudaEvent_t start = nullptr;
    cudaEvent_t stop = nullptr;
    CUDA_CHECK(cudaEventCreate(&start));
    try {
        CUDA_CHECK(cudaEventCreate(&stop));
        std::vector<float> samples;
        samples.reserve(kSamples);
        for (int sample = 0; sample < kSamples; ++sample) {
            CUDA_CHECK(cudaEventRecord(start, stream));
            for (int repetition = 0; repetition < repeats; ++repetition) {
                variant.launch(dA, dB, dC, m, n, k, stream);
            }
            CUDA_CHECK(cudaEventRecord(stop, stream));
            CUDA_CHECK(cudaEventSynchronize(stop));
            float elapsedMs = 0.0f;
            CUDA_CHECK(cudaEventElapsedTime(&elapsedMs, start, stop));
            samples.push_back(elapsedMs / repeats);
        }

        std::vector<float> actual(expected.size());
        CUDA_CHECK(cudaMemcpyAsync(
            actual.data(), dC, actual.size() * sizeof(float),
            cudaMemcpyDeviceToHost, stream));
        CUDA_CHECK(cudaStreamSynchronize(stream));
        compareResults(expected, actual, variant.name, m, n, k);

        std::cout << ",median_ms=" << std::fixed << std::setprecision(6)
                  << median(samples) << ",samples_ms=";
        for (std::size_t i = 0; i < samples.size(); ++i) {
            if (i != 0) {
                std::cout << ';';
            }
            std::cout << samples[i];
        }
        std::cout << ",repeats_per_sample=" << repeats << '\n';
        CUDA_CHECK(cudaEventDestroy(stop));
        stop = nullptr;
        CUDA_CHECK(cudaEventDestroy(start));
        start = nullptr;
    } catch (...) {
        if (stop != nullptr) {
            cudaEventDestroy(stop);
        }
        if (start != nullptr) {
            cudaEventDestroy(start);
        }
        throw;
    }
}

void runCase(int m, int n, int k, int repeats) {
    if (m <= 0 || n <= 0 || k <= 0) {
        throw std::invalid_argument("M, N, and K must all be positive");
    }
    const std::size_t aElements = checkedElements(m, k);
    const std::size_t bElements = checkedElements(k, n);
    const std::size_t cElements = checkedElements(m, n);
    if (aElements > std::numeric_limits<std::size_t>::max() / sizeof(float) ||
        bElements > std::numeric_limits<std::size_t>::max() / sizeof(float) ||
        cElements > std::numeric_limits<std::size_t>::max() / sizeof(float)) {
        throw std::overflow_error("matrix byte count overflows size_t");
    }

    std::vector<float> a(aElements);
    std::vector<float> b(bElements);
    makeInputs(a, b);
    const std::vector<float> expected = referenceGemm(a, b, m, n, k);

    float* dA = nullptr;
    float* dB = nullptr;
    float* dC = nullptr;
    cudaStream_t stream = nullptr;
    try {
        CUDA_CHECK(cudaMalloc(
            reinterpret_cast<void**>(&dA), aElements * sizeof(float)));
        CUDA_CHECK(cudaMalloc(
            reinterpret_cast<void**>(&dB), bElements * sizeof(float)));
        CUDA_CHECK(cudaMalloc(
            reinterpret_cast<void**>(&dC), cElements * sizeof(float)));
        CUDA_CHECK(cudaMemcpy(
            dA, a.data(), aElements * sizeof(float), cudaMemcpyHostToDevice));
        CUDA_CHECK(cudaMemcpy(
            dB, b.data(), bElements * sizeof(float), cudaMemcpyHostToDevice));
        CUDA_CHECK(cudaStreamCreateWithFlags(&stream, cudaStreamNonBlocking));

        std::cout << "\nshape=" << m << "x" << n << "x" << k
                  << ",dtype=fp32,alpha=1,beta=0\n"
                  << "stage,correctness,max_abs,max_rel,median_ms,"
                     "samples_ms,repeats_per_sample\n";
        for (const Variant& variant : kVariants) {
            runVariant(
                variant, dA, dB, dC, m, n, k, repeats, stream, expected);
        }

        CUDA_CHECK(cudaStreamDestroy(stream));
        stream = nullptr;
        CUDA_CHECK(cudaFree(dC));
        dC = nullptr;
        CUDA_CHECK(cudaFree(dB));
        dB = nullptr;
        CUDA_CHECK(cudaFree(dA));
        dA = nullptr;
    } catch (...) {
        if (stream != nullptr) {
            cudaStreamDestroy(stream);
        }
        if (dC != nullptr) {
            cudaFree(dC);
        }
        if (dB != nullptr) {
            cudaFree(dB);
        }
        if (dA != nullptr) {
            cudaFree(dA);
        }
        throw;
    }
}

int parsePositiveInt(const char* text, const char* name) {
    std::size_t parsed = 0;
    const long long value = std::stoll(text, &parsed);
    if (parsed != std::string(text).size() ||
        value <= 0 ||
        value > std::numeric_limits<int>::max()) {
        throw std::invalid_argument(
            std::string(name) + " must be an integer in [1, INT_MAX]");
    }
    return static_cast<int>(value);
}

}  // namespace

int main(int argc, char** argv) {
    try {
        if (argc == 1) {
            runCase(1, 1, 1, 50);
            runCase(65, 33, 7, 50);
            runCase(32, 32, 64, 50);
            return 0;
        }
        if (argc != 4 && argc != 5) {
            std::cerr << "usage: " << argv[0]
                      << " M N K [repeats_per_sample]\n";
            return 2;
        }
        const int m = parsePositiveInt(argv[1], "M");
        const int n = parsePositiveInt(argv[2], "N");
        const int k = parsePositiveInt(argv[3], "K");
        const int repeats = argc == 5
            ? parsePositiveInt(argv[4], "repeats_per_sample")
            : 50;
        runCase(m, n, k, repeats);
        return 0;
    } catch (const std::exception& error) {
        std::cerr << "error: " << error.what() << '\n';
        return 1;
    }
}
