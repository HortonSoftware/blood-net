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
// Letters up to the last place that a text has.
template <int N> void letters(char (&field)[N], int k) {
    for (int i = 0; i < N - 1; i++) field[i] = 'a' + (k + i) % 26;
    field[N - 1] = 0;
}
// Who somebody is, as Valve's own functions write it: a Steam account, and one that is none.
inline void accounts() {
    { Filled<SteamNetworkingIdentity> x; x->SetSteamID64(76561197960265729ull); }
    { Filled<SteamNetworkingIdentity> x; x->SetIPv4Addr(0x7F000001, 7777); }
}
