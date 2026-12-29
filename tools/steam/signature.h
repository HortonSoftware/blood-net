// What the check writes about our declarations is compared here, by the C++ compiler, with Valve's own.
#pragma once
#include <type_traits>
#include "steam/steam_api.h"
#include "steam/steam_gameserver.h"
#include "steam/steamnetworkingfakeip.h"
#include "steam/steam_api_flat.h"

// p pointer, b1 truth, i4 u4 i8 .. whole numbers, f4 f8, s a struct by value, v nothing.
template <class T> constexpr int kind() {
    if constexpr (std::is_void_v<T>) return 'v';
    else if constexpr (std::is_pointer_v<T> || std::is_reference_v<T>) return 'p';
    else if constexpr (std::is_same_v<T, bool>) return 'b' + 256 * '1';
    else if constexpr (std::is_enum_v<T>) return 'i' + 256 * ('0' + sizeof(T));
    else if constexpr (std::is_floating_point_v<T>) return 'f' + 256 * ('0' + sizeof(T));
    else if constexpr (std::is_integral_v<T>) return (std::is_signed_v<T> ? 'i' : 'u') + 256 * ('0' + sizeof(T));
    else return 's';
}
constexpr int next_kind(const char *&s) {
    int k = *s++;
    if (*s && *s != ' ') k += 256 * *s++;
    if (*s == ' ') s++;
    return k;
}
// Blood may also carry a pointer as a whole number of its size.
constexpr bool fits(int ours, int valves) { return ours == valves || (ours == 'u' + 256 * '8' && valves == 'p'); }
template <class R, class... A> constexpr bool same(R (*)(A...), const char *s) {
    bool ok = fits(next_kind(s), kind<R>());
    ((ok = ok && fits(next_kind(s), kind<A>())), ...);
    return ok && *s == 0;
}
#define FUNCTION(name, kinds) static_assert(same(&name, kinds), #name);
#define NUMBER(name, value) static_assert((unsigned long long)(name) == (unsigned long long)(value), #name);
