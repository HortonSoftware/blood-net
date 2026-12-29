// Fills Valve's structs by field name, so the C++ compiler decides where each value goes, and writes their bytes.
// Links against nothing of Valve's: it only needs the headers.
#pragma once
#include <cstdio>
#include <cstring>
#include <type_traits>
#include "steam/steam_api.h"
#include "steam/isteamgameserver.h"
#include "steam/steamnetworkingfakeip.h"

static FILE *out;
// Every byte starts as 0xEE, so a reader that lands in the padding shows. Size first, then the bytes.
template <class T> struct Filled {
    alignas(16) unsigned char bytes[sizeof(T)];
    Filled() { memset(bytes, 0xEE, sizeof bytes); }
    ~Filled() { int n = sizeof(T); fwrite(&n, 4, 1, out); fwrite(bytes, 1, n, out); }
    T *operator->() { return reinterpret_cast<T *>(bytes); }
};
template <class T> void put(T &field, unsigned long long v) {
    if constexpr (std::is_class_v<T>) { static_assert(sizeof(T) == 8); memcpy(&field, &v, 8); } // CSteamID, CGameID
    else if constexpr (std::is_same_v<T, bool>) field = v != 0;
    else field = (T)v;
}
