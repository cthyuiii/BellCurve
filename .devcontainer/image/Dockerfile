FROM mcr.microsoft.com/devcontainers/base:trixie

# C/C++ toolchain; every other language comes from devcontainer.json features.
RUN apt-get update \
    && DEBIAN_FRONTEND=noninteractive apt-get install -y --no-install-recommends \
        build-essential cmake cppcheck valgrind clang clang-format lldb llvm gdb meson ninja-build \
    && rm -rf /var/lib/apt/lists/*
