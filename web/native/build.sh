#!/bin/sh
# C++20 -> public/race.wasm, không cần emscripten: chỉ clang + wasm-ld
set -e
cd "$(dirname "$0")/.."
clang++ --target=wasm32 -std=c++20 -O3 -nostdlib -ffreestanding -fno-exceptions -fno-rtti -fno-threadsafe-statics \
  -Wall -Wextra -Wl,--no-entry -Wl,--export-dynamic -Wl,--strip-all -Wl,-z,stack-size=65536 \
  -o public/race.wasm native/race.cpp
ls -l public/race.wasm
