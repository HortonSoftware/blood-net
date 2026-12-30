// What the check writes about our declarations is compared here, by the C++ compiler, with Valve's own.
#pragma once
#include <string_view>
#include <type_traits>
#include "steam/steam_api.h"
#include "steam/steam_gameserver.h"
#include "steam/steamnetworkingfakeip.h"
#include "steam/steam_api_flat.h"

// The words for a type. By value: v nothing, b1 truth, i4 u4 i8 .. whole numbers, f4 f8. Behind a pointer: * bytes that are only
// read, & bytes that are written, p bytes of either sort, *u4 &i4 .. one value or many of that kind, t a text that ends with zero, hNAME one of
// Valve's classes, (i4,t) a function of ours that Valve calls.
template <class T> constexpr bool fits(std::string_view &s);
constexpr bool take(std::string_view &s, std::string_view word) {
    if (s.substr(0, word.size()) != word) return false;
    s.remove_prefix(word.size());
    return true;
}
template <class T> constexpr std::string_view name() {
    std::string_view all = __PRETTY_FUNCTION__;
    size_t from = all.find("T = ") + 4;
    return all.substr(from, all.size() - from - 1);
}
template <class T> constexpr bool number(std::string_view &s) {
    char how = std::is_same_v<T, bool> ? 'b' : std::is_floating_point_v<T> ? 'f' : std::is_enum_v<T> || std::is_signed_v<T> ? 'i' : 'u';
    char word[2] = {how, (char)('0' + sizeof(T))};
    return take(s, std::string_view(word, 2));
}
template <class T> struct Calls : std::false_type {};
template <class R, class... A> struct Calls<R(A...)> : std::is_void<R> {
    static constexpr bool with(std::string_view &s) {
        bool ok = take(s, "("), first = true;
        ((ok = ok && (first || take(s, ",")) && fits<A>(s), first = false), ...);
        return ok && take(s, ")");
    }
};
template <class P> constexpr bool behind(std::string_view &s) {
    using Whole = std::remove_pointer_t<std::remove_reference_t<P>>;
    using T = std::remove_cv_t<Whole>;
    if constexpr (Calls<T>::value) return Calls<T>::with(s);
    else {
        if constexpr (std::is_same_v<Whole, const char>) if (take(s, "t")) return true;
        if constexpr (std::is_class_v<T>) if (take(s, "h")) return take(s, name<T>());
        // Blood may also carry a pointer as a whole number of its size.
        if (take(s, "u8")) return true;
        constexpr bool id = std::is_same_v<T, CSteamID> || std::is_same_v<T, CGameID>;
        constexpr bool bytes = std::is_void_v<T> || std::is_array_v<T> || (std::is_class_v<T> && !id) || std::is_same_v<T, char> || std::is_same_v<T, uint8>;
        if (bytes && take(s, "p")) return true;
        if (!take(s, std::is_const_v<Whole> ? "*" : "&")) return false;
        if constexpr (bytes) return true;
        else if constexpr (id || std::is_pointer_v<T>) return take(s, "u8");
        else return number<T>(s);
    }
}
template <class T> constexpr bool fits(std::string_view &s) {
    if constexpr (std::is_void_v<T>) return take(s, "v");
    else if constexpr (std::is_pointer_v<T> || std::is_reference_v<T>) return behind<T>(s);
    else if constexpr (std::is_enum_v<T> || std::is_arithmetic_v<T>) return number<T>(s);
    else return false;
}
template <class R, class... A> constexpr bool same(R (*)(A...), std::string_view s) {
    bool ok = fits<R>(s);
    ((ok = ok && take(s, " ") && fits<A>(s)), ...);
    return ok && s.empty();
}
#define FUNCTION(name, kinds) static_assert(same(&name, kinds), #name);
#define NUMBER(name, value) static_assert((unsigned long long)(name) == (unsigned long long)(value), #name);
