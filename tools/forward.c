/* Stands in for clang.exe, lld-link.exe and wasm-ld.exe. Zig carries all three inside; Blood looks for files with
   these names. One program under three names: it asks the zig.exe beside its folder for the tool it is named after. */
#include <windows.h>
#include <stdio.h>
#include <stdlib.h>
#include <wchar.h>

int main(void) {
    static wchar_t self[4096], zig[4096];
    DWORD n = GetModuleFileNameW(NULL, self, 4096);
    if (n == 0 || n >= 4096) return 127;
    wchar_t *name = wcsrchr(self, L'\\');
    if (!name) return 127;
    *name++ = 0;                                             /* self: .tools\shim, name: clang.exe */
    wchar_t *dot = wcsrchr(name, L'.');
    if (dot) *dot = 0;
    _snwprintf(zig, 4096, L"%ls\\..\\zig-0.17.0\\zig.exe", self);

    const wchar_t *args = GetCommandLineW();                 /* everything after our own name, untouched */
    if (*args == L'"') { args++; while (*args && *args != L'"') args++; if (*args) args++; }
    else while (*args && *args != L' ' && *args != L'\t') args++;
    size_t size = wcslen(zig) + wcslen(name) + wcslen(args) + 8;
    wchar_t *line = malloc(size * sizeof *line);
    if (!line) return 127;
    _snwprintf(line, size, L"\"%ls\" %ls%ls", zig, name, args);

    /* If we are ended, so is the compiler: a build that is stopped leaves nothing running. */
    HANDLE job = CreateJobObjectW(NULL, NULL);
    JOBOBJECT_EXTENDED_LIMIT_INFORMATION limit = {0};
    limit.BasicLimitInformation.LimitFlags = JOB_OBJECT_LIMIT_KILL_ON_JOB_CLOSE;
    SetInformationJobObject(job, JobObjectExtendedLimitInformation, &limit, sizeof limit);
    STARTUPINFOW start = { .cb = sizeof start, .dwFlags = STARTF_USESTDHANDLES, .hStdInput = GetStdHandle(STD_INPUT_HANDLE),
        .hStdOutput = GetStdHandle(STD_OUTPUT_HANDLE), .hStdError = GetStdHandle(STD_ERROR_HANDLE) };
    PROCESS_INFORMATION child = {0};
    if (!CreateProcessW(zig, line, NULL, NULL, TRUE, CREATE_SUSPENDED, NULL, NULL, &start, &child)) {
        DWORD why = GetLastError();
        fwprintf(stderr, L"%ls did not start: Windows error %lu. Was it deleted, or held back by a virus scanner?\n", zig, why);
        return 127;
    }
    AssignProcessToJobObject(job, child.hProcess);
    ResumeThread(child.hThread);
    WaitForSingleObject(child.hProcess, INFINITE);
    DWORD code = 1;
    GetExitCodeProcess(child.hProcess, &code);
    return (int)code;
}
