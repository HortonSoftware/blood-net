// A library of our own with the names of Valve's functions, which writes down each call. It knows nothing of Steam and opens nothing: SteamAPI_Init and its kin are
// not in here. Valve's headers say what each function takes, so a call with other things in other places comes out wrong.
#define STEAM_API_EXPORTS
#include "steam/steam_api_flat.h"
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <vector>

#define SAY(...) (fprintf(stderr, "    "), fprintf(stderr, __VA_ARGS__), fputc('\n', stderr), fflush(stderr))
#define ID(x) ((unsigned long long)(x))
static bool is(const char *what) { const char *s = getenv("OWN_VALVE"); return s && strstr(s, what); }

enum { UTILS, RELAY, SOCKETS, LOBBIES, FRIENDS, USER, STATS, APPS, SERVER, SERVER_UTILS, SERVER_SOCKETS, ALL };
static const char *names[ALL] = { "utils", "relay", "sockets", "lobbies", "friends", "user", "stats", "apps", "server", "server utils", "server sockets" };
static char box[ALL][16];
static const char *who(const void *p) { for (int i = 0; i < ALL; i++) if (p == box[i]) return names[i]; return p ? "SOMETHING ELSE" : "NOTHING"; }
template <class T> T *hands_out(int i) { SAY("asked for %s", names[i]); char no[40]; sprintf(no, "no %s", names[i]); return is(no) ? nullptr : (T *)box[i]; }
static unsigned sum(const void *p, long long n) { unsigned s = 0; for (long long i = 0; i < n; i++) s = s * 31 + ((const unsigned char *)p)[i]; return s; }

S_API ISteamUtils *SteamAPI_SteamUtils_v010() { return hands_out<ISteamUtils>(UTILS); }
S_API ISteamNetworkingUtils *SteamAPI_SteamNetworkingUtils_SteamAPI_v004() { return hands_out<ISteamNetworkingUtils>(RELAY); }
S_API ISteamNetworkingSockets *SteamAPI_SteamNetworkingSockets_SteamAPI_v012() { return hands_out<ISteamNetworkingSockets>(SOCKETS); }
S_API ISteamMatchmaking *SteamAPI_SteamMatchmaking_v009() { return hands_out<ISteamMatchmaking>(LOBBIES); }
S_API ISteamFriends *SteamAPI_SteamFriends_v017() { return hands_out<ISteamFriends>(FRIENDS); }
S_API ISteamUser *SteamAPI_SteamUser_v023() { return hands_out<ISteamUser>(USER); }
S_API ISteamUserStats *SteamAPI_SteamUserStats_v013() { return hands_out<ISteamUserStats>(STATS); }
S_API ISteamApps *SteamAPI_SteamApps_v008() { return hands_out<ISteamApps>(APPS); }
#ifndef WITHOUT_ONE
S_API ISteamGameServer *SteamAPI_SteamGameServer_v015() { return hands_out<ISteamGameServer>(SERVER); }
#endif
S_API ISteamUtils *SteamAPI_SteamGameServerUtils_v010() { return hands_out<ISteamUtils>(SERVER_UTILS); }
S_API ISteamNetworkingSockets *SteamAPI_SteamGameServerNetworkingSockets_SteamAPI_v012() { return hands_out<ISteamNetworkingSockets>(SERVER_SOCKETS); }

S_API bool S_CALLTYPE SteamAPI_IsSteamRunning() { return !is("not running"); }
S_API HSteamPipe S_CALLTYPE SteamAPI_GetHSteamPipe() { return 41; }
S_API HSteamPipe S_CALLTYPE SteamGameServer_GetHSteamPipe() { return 42; }

// ---- News ----
struct Letter { int number; char *bytes; int size; };
struct Answer { SteamAPICall_t call; int number; char *bytes; int size; bool failed; };
static std::vector<Letter> due; static std::vector<Answer> answers; static Letter given; static bool lent = false; static int frames = 0;
template <class T> static char *copy(const T &t) { char *b = (char *)malloc(sizeof(T)); memcpy(b, &t, sizeof(T)); return b; }
template <class T> static void tell(const T &t, int size = sizeof(T)) { due.push_back({ T::k_iCallback, copy(t), size }); }
template <class T> static void answer(SteamAPICall_t call, const T &t, bool failed = false) {
	answers.push_back({ call, T::k_iCallback, copy(t), (int)sizeof(T), failed });
	SteamAPICallCompleted_t c; c.m_hAsyncCall = call; c.m_iCallback = T::k_iCallback; c.m_cubParam = sizeof(T); tell(c);
}
static const uint64 LOBBY = 109775240917156840ull, ANN = 76561197960265729ull, BEN = 76561197960265730ull;

S_API void S_CALLTYPE SteamAPI_ManualDispatch_Init() { SAY("news by hand"); }
S_API void S_CALLTYPE SteamAPI_ManualDispatch_RunFrame(HSteamPipe pipe) {
	SAY("round %d for pipe %d", ++frames, pipe);
	if (frames != 1) return;
	{ SteamServersConnected_t t; tell(t); }
	{ SteamServerConnectFailure_t t; t.m_eResult = k_EResultNoConnection; t.m_bStillRetrying = true; tell(t); }
	{ SteamServersDisconnected_t t; t.m_eResult = k_EResultServiceUnavailable; tell(t); }
	{ ValidateAuthTicketResponse_t t; t.m_SteamID = CSteamID(BEN); t.m_eAuthSessionResponse = k_EAuthSessionResponseVACBanned; t.m_OwnerSteamID = CSteamID(ANN); tell(t); }
	{ GetAuthSessionTicketResponse_t t; t.m_hAuthTicket = 7; t.m_eResult = k_EResultOK; tell(t); }
	{ GameLobbyJoinRequested_t t; t.m_steamIDLobby = CSteamID(LOBBY); t.m_steamIDFriend = CSteamID(BEN); tell(t); }
	{ GameRichPresenceJoinRequested_t t; memset(&t, 0, sizeof t); t.m_steamIDFriend = CSteamID(BEN); strcpy(t.m_rgchConnect, "+join web:ABCDEFGHJK"); tell(t); }
	{ LobbyCreated_t t; t.m_eResult = k_EResultOK; t.m_ulSteamIDLobby = LOBBY; tell(t); answer(501, t); }
	{ LobbyEnter_t t; t.m_ulSteamIDLobby = LOBBY + 1; t.m_rgfChatPermissions = 0xFFFFFFFF; t.m_bLocked = true; t.m_EChatRoomEnterResponse = k_EChatRoomEnterResponseFull; tell(t); answer(502, t); }
	{ LobbyMatchList_t t; t.m_nLobbiesMatching = 3; tell(t); answer(503, t); answer(504, t, true); }
	{ LobbyChatUpdate_t t; t.m_ulSteamIDLobby = LOBBY + 2; t.m_ulSteamIDUserChanged = BEN; t.m_ulSteamIDMakingChange = ANN; t.m_rgfChatMemberStateChange = 1; tell(t); }
	{ LobbyKicked_t t; t.m_ulSteamIDLobby = LOBBY + 3; t.m_ulSteamIDAdmin = ANN; t.m_bKickedDueToDisconnect = true; tell(t); }
	{ LobbyDataUpdate_t t; t.m_ulSteamIDLobby = LOBBY; t.m_ulSteamIDMember = LOBBY; t.m_bSuccess = 1; tell(t); }
	{ LobbyCreated_t t; t.m_eResult = k_EResultOK; t.m_ulSteamIDLobby = LOBBY; tell(t, 8); }
	{ AppResumingFromSuspend_t t; tell(t); }
	{ NewUrlLaunchParameters_t t; tell(t); }
	{ SteamNetConnectionStatusChangedCallback_t t; memset(&t, 0, sizeof t); t.m_hConn = 11; t.m_info.m_identityRemote.SetSteamID64(BEN); t.m_info.m_hListenSocket = 21; t.m_info.m_eState = k_ESteamNetworkingConnectionState_Connecting;
	  t.m_eOldState = k_ESteamNetworkingConnectionState_None; tell(t);
	  t.m_hConn = 12; t.m_info.m_hListenSocket = 0; t.m_info.m_eState = k_ESteamNetworkingConnectionState_ProblemDetectedLocally; t.m_info.m_eEndReason = k_ESteamNetConnectionEnd_Misc_Timeout; strcpy(t.m_info.m_szEndDebug, "Timed out on steamid:76561197960265730"); tell(t); }
	{ SteamRelayNetworkStatus_t t; memset(&t, 0, sizeof t); t.m_eAvail = k_ESteamNetworkingAvailability_Current; t.m_bPingMeasurementInProgress = 1; t.m_eAvailNetworkConfig = k_ESteamNetworkingAvailability_Failed; strcpy(t.m_debugMsg, "OK"); tell(t); }
	{ IPCFailure_t t; t.m_eFailureType = 0; tell(t); }
	{ SteamShutdown_t t; tell(t); }
}
S_API bool S_CALLTYPE SteamAPI_ManualDispatch_GetNextCallback(HSteamPipe pipe, CallbackMsg_t *msg) {
	if (lent) SAY("WRONG: the last letter was not given back");
	if (pipe != 41 && pipe != 42) SAY("WRONG: pipe %d", pipe);
	if (due.empty()) return false;
	given = due.front(); due.erase(due.begin()); lent = true;
	msg->m_hSteamUser = 9; msg->m_iCallback = given.number; msg->m_pubParam = (uint8 *)given.bytes; msg->m_cubParam = given.size;
	return true;
}
S_API void S_CALLTYPE SteamAPI_ManualDispatch_FreeLastCallback(HSteamPipe) {
	if (!lent) SAY("WRONG: there is no letter to give back");
	memset(given.bytes, 0xEE, given.size); free(given.bytes); lent = false;
}
S_API bool S_CALLTYPE SteamAPI_ManualDispatch_GetAPICallResult(HSteamPipe pipe, SteamAPICall_t call, void *into, int size, int number, bool *failed) {
	if (!lent || given.number != SteamAPICallCompleted_t::k_iCallback) SAY("WRONG: the letter went back before its answer was fetched");
	for (auto &a : answers) if (a.call == call) {
		if (a.number != number || a.size != size) SAY("WRONG: answer %d of %d bytes, not %d of %d", number, size, a.number, a.size);
		memcpy(into, a.bytes, size); *failed = a.failed; return true;
	}
	SAY("WRONG: nobody asked call %llu", ID(call)); return false;
}

// ---- This player and their friends ----
S_API bool SteamAPI_ISteamUser_BLoggedOn(ISteamUser *me) { SAY("%s: BLoggedOn", who(me)); return true; }
S_API uint64_steamid SteamAPI_ISteamUser_GetSteamID(ISteamUser *me) { SAY("%s: GetSteamID", who(me)); return ANN; }
S_API uint64_steamid SteamAPI_ISteamApps_GetAppOwner(ISteamApps *me) { SAY("%s: GetAppOwner", who(me)); return BEN; }
S_API int SteamAPI_ISteamApps_GetLaunchCommandLine(ISteamApps *me, char *into, int room) { SAY("%s: GetLaunchCommandLine, room for %d", who(me), room); strcpy(into, "+connect_lobby 109775240917156840"); return (int)strlen(into); }
S_API const char *SteamAPI_ISteamFriends_GetFriendPersonaName(ISteamFriends *me, uint64_steamid id) { SAY("%s: GetFriendPersonaName %llu", who(me), ID(id)); return id == ANN ? "Ann \xC3\x84" : nullptr; }
S_API int SteamAPI_ISteamFriends_GetFriendCount(ISteamFriends *me, int flags) { SAY("%s: GetFriendCount %d", who(me), flags); return 2; }
S_API uint64_steamid SteamAPI_ISteamFriends_GetFriendByIndex(ISteamFriends *me, int i, int flags) { SAY("%s: GetFriendByIndex %d %d", who(me), i, flags); return BEN + i; }
S_API EPersonaState SteamAPI_ISteamFriends_GetFriendPersonaState(ISteamFriends *me, uint64_steamid id) { SAY("%s: GetFriendPersonaState %llu", who(me), ID(id)); return k_EPersonaStateAway; }
S_API bool SteamAPI_ISteamFriends_GetFriendGamePlayed(ISteamFriends *me, uint64_steamid id, FriendGameInfo_t *into) {
	SAY("%s: GetFriendGamePlayed %llu", who(me), ID(id));
	if (id == ANN) return false;
	into->m_gameID = CGameID(id == BEN ? 480 : 481); into->m_unGameIP = 1; into->m_usGamePort = 2; into->m_usQueryPort = 3; into->m_steamIDLobby = CSteamID(LOBBY);
	return true;
}
S_API const char *SteamAPI_ISteamFriends_GetFriendRichPresence(ISteamFriends *me, uint64_steamid id, const char *key) { SAY("%s: GetFriendRichPresence %llu \"%s\"", who(me), ID(id), key); return "+join web:ABCDEFGHJK"; }
S_API bool SteamAPI_ISteamFriends_SetRichPresence(ISteamFriends *me, const char *key, const char *value) { SAY("%s: SetRichPresence \"%s\" \"%s\"", who(me), key, value); return true; }
S_API void SteamAPI_ISteamFriends_ClearRichPresence(ISteamFriends *me) { SAY("%s: ClearRichPresence", who(me)); }
S_API void SteamAPI_ISteamFriends_ActivateGameOverlayInviteDialog(ISteamFriends *me, uint64_steamid lobby) { SAY("%s: ActivateGameOverlayInviteDialog %llu", who(me), ID(lobby)); }
S_API void SteamAPI_ISteamFriends_ActivateGameOverlayInviteDialogConnectString(ISteamFriends *me, const char *text) { SAY("%s: ActivateGameOverlayInviteDialogConnectString \"%s\"", who(me), text); }
S_API bool SteamAPI_ISteamFriends_InviteUserToGame(ISteamFriends *me, uint64_steamid id, const char *text) { SAY("%s: InviteUserToGame %llu \"%s\"", who(me), ID(id), text); return true; }
S_API uint32 SteamAPI_ISteamUtils_GetAppID(ISteamUtils *me) { SAY("%s: GetAppID", who(me)); return is("other game") ? 481 : 480; }
S_API bool SteamAPI_ISteamUtils_IsOverlayEnabled(ISteamUtils *me) { SAY("%s: IsOverlayEnabled", who(me)); return true; }
S_API bool SteamAPI_ISteamUserStats_SetAchievement(ISteamUserStats *me, const char *name) { SAY("%s: SetAchievement \"%s\"", who(me), name); return strcmp(name, "LATER") != 0; }
S_API bool SteamAPI_ISteamUserStats_StoreStats(ISteamUserStats *me) { SAY("%s: StoreStats", who(me)); return true; }

// ---- Lobbies ----
S_API SteamAPICall_t SteamAPI_ISteamMatchmaking_CreateLobby(ISteamMatchmaking *me, ELobbyType kind, int places) { SAY("%s: CreateLobby %d %d", who(me), kind, places); return 501; }
S_API SteamAPICall_t SteamAPI_ISteamMatchmaking_JoinLobby(ISteamMatchmaking *me, uint64_steamid lobby) { SAY("%s: JoinLobby %llu", who(me), ID(lobby)); return 502; }
S_API void SteamAPI_ISteamMatchmaking_LeaveLobby(ISteamMatchmaking *me, uint64_steamid lobby) { SAY("%s: LeaveLobby %llu", who(me), ID(lobby)); }
S_API int SteamAPI_ISteamMatchmaking_GetNumLobbyMembers(ISteamMatchmaking *me, uint64_steamid lobby) { SAY("%s: GetNumLobbyMembers %llu", who(me), ID(lobby)); return 2; }
S_API uint64_steamid SteamAPI_ISteamMatchmaking_GetLobbyMemberByIndex(ISteamMatchmaking *me, uint64_steamid lobby, int i) { SAY("%s: GetLobbyMemberByIndex %llu %d", who(me), ID(lobby), i); return ANN + i; }
S_API uint64_steamid SteamAPI_ISteamMatchmaking_GetLobbyOwner(ISteamMatchmaking *me, uint64_steamid lobby) { SAY("%s: GetLobbyOwner %llu", who(me), ID(lobby)); return BEN; }
S_API bool SteamAPI_ISteamMatchmaking_SetLobbyType(ISteamMatchmaking *me, uint64_steamid lobby, ELobbyType kind) { SAY("%s: SetLobbyType %llu %d", who(me), ID(lobby), kind); return true; }
S_API bool SteamAPI_ISteamMatchmaking_SetLobbyMemberLimit(ISteamMatchmaking *me, uint64_steamid lobby, int places) { SAY("%s: SetLobbyMemberLimit %llu %d", who(me), ID(lobby), places); return true; }
S_API bool SteamAPI_ISteamMatchmaking_SetLobbyJoinable(ISteamMatchmaking *me, uint64_steamid lobby, bool on) { SAY("%s: SetLobbyJoinable %llu %d", who(me), ID(lobby), on); return true; }
S_API bool SteamAPI_ISteamMatchmaking_SetLobbyData(ISteamMatchmaking *me, uint64_steamid lobby, const char *key, const char *value) { SAY("%s: SetLobbyData %llu \"%s\" \"%s\"", who(me), ID(lobby), key, value); return true; }
S_API const char *SteamAPI_ISteamMatchmaking_GetLobbyData(ISteamMatchmaking *me, uint64_steamid lobby, const char *key) { SAY("%s: GetLobbyData %llu \"%s\"", who(me), ID(lobby), key); return strcmp(key, "tag") ? "" : "floe 3"; }
S_API bool SteamAPI_ISteamMatchmaking_InviteUserToLobby(ISteamMatchmaking *me, uint64_steamid lobby, uint64_steamid id) { SAY("%s: InviteUserToLobby %llu %llu", who(me), ID(lobby), ID(id)); return true; }
S_API void SteamAPI_ISteamMatchmaking_AddRequestLobbyListStringFilter(ISteamMatchmaking *me, const char *key, const char *value, ELobbyComparison how) { SAY("%s: StringFilter \"%s\" \"%s\" %d", who(me), key, value, how); }
S_API void SteamAPI_ISteamMatchmaking_AddRequestLobbyListFilterSlotsAvailable(ISteamMatchmaking *me, int n) { SAY("%s: FilterSlotsAvailable %d", who(me), n); }
S_API void SteamAPI_ISteamMatchmaking_AddRequestLobbyListDistanceFilter(ISteamMatchmaking *me, ELobbyDistanceFilter far_) { SAY("%s: DistanceFilter %d", who(me), far_); }
S_API void SteamAPI_ISteamMatchmaking_AddRequestLobbyListResultCountFilter(ISteamMatchmaking *me, int most) { SAY("%s: ResultCountFilter %d", who(me), most); }
S_API SteamAPICall_t SteamAPI_ISteamMatchmaking_RequestLobbyList(ISteamMatchmaking *me) { SAY("%s: RequestLobbyList", who(me)); return 503; }
S_API uint64_steamid SteamAPI_ISteamMatchmaking_GetLobbyByIndex(ISteamMatchmaking *me, int i) { SAY("%s: GetLobbyByIndex %d", who(me), i); return LOBBY + i; }

// ---- Lines ----
static void shown(const SteamNetworkingIdentity &i, char *into) { sprintf(into, "kind %d, %d bytes, %llu", i.m_eType, i.m_cbSize, ID(i.m_steamID64)); }
S_API void SteamAPI_SteamNetworkingIdentity_SetSteamID64(SteamNetworkingIdentity *me, uint64 id) { me->m_eType = k_ESteamNetworkingIdentityType_SteamID; me->m_cbSize = sizeof(id); me->m_steamID64 = id; }
S_API bool SteamAPI_ISteamNetworkingUtils_SetGlobalConfigValueInt32(ISteamNetworkingUtils *me, ESteamNetworkingConfigValue what, int32 value) { SAY("%s: SetGlobalConfigValueInt32 %d %d", who(me), what, value); return true; }
S_API void SteamAPI_ISteamNetworkingUtils_InitRelayNetworkAccess(ISteamNetworkingUtils *me) { SAY("%s: InitRelayNetworkAccess", who(me)); }
S_API ESteamNetworkingAvailability SteamAPI_ISteamNetworkingUtils_GetRelayNetworkStatus(ISteamNetworkingUtils *me, SteamRelayNetworkStatus_t *more) {
	SAY("%s: GetRelayNetworkStatus", who(me)); memset(more, 0x55, sizeof *more); more->m_eAvail = k_ESteamNetworkingAvailability_Failed; strcpy(more->m_debugMsg, "no way to a relay"); return k_ESteamNetworkingAvailability_CannotTry;
}
S_API HSteamListenSocket SteamAPI_ISteamNetworkingSockets_CreateListenSocketP2P(ISteamNetworkingSockets *me, int port, int n, const SteamNetworkingConfigValue_t *o) { SAY("%s: CreateListenSocketP2P %d, %d options at %s", who(me), port, n, o ? "SOMETHING" : "nothing"); return is("no ear") ? 0 : 21; }
S_API bool SteamAPI_ISteamNetworkingSockets_CloseListenSocket(ISteamNetworkingSockets *me, HSteamListenSocket s) { SAY("%s: CloseListenSocket %u", who(me), s); return true; }
S_API HSteamNetPollGroup SteamAPI_ISteamNetworkingSockets_CreatePollGroup(ISteamNetworkingSockets *me) { SAY("%s: CreatePollGroup", who(me)); return is("no group") ? 0 : 31; }
S_API bool SteamAPI_ISteamNetworkingSockets_DestroyPollGroup(ISteamNetworkingSockets *me, HSteamNetPollGroup g) { SAY("%s: DestroyPollGroup %u", who(me), g); return true; }
S_API HSteamNetConnection SteamAPI_ISteamNetworkingSockets_ConnectP2P(ISteamNetworkingSockets *me, const SteamNetworkingIdentity &to, int port, int n, const SteamNetworkingConfigValue_t *o) {
	char t[80]; shown(to, t); SAY("%s: ConnectP2P (%s) %d, %d options at %s", who(me), t, port, n, o ? "SOMETHING" : "nothing"); return to.m_steamID64 == BEN ? 12 : 0;
}
S_API bool SteamAPI_ISteamNetworkingSockets_SetConnectionPollGroup(ISteamNetworkingSockets *me, HSteamNetConnection c, HSteamNetPollGroup g) { SAY("%s: SetConnectionPollGroup %u %u", who(me), c, g); return true; }
S_API EResult SteamAPI_ISteamNetworkingSockets_AcceptConnection(ISteamNetworkingSockets *me, HSteamNetConnection c) { SAY("%s: AcceptConnection %u", who(me), c); return k_EResultDuplicateRequest; }
S_API bool SteamAPI_ISteamNetworkingSockets_CloseConnection(ISteamNetworkingSockets *me, HSteamNetConnection c, int why, const char *text, bool linger) { SAY("%s: CloseConnection %u %d \"%s\" %d", who(me), c, why, text, linger); return true; }
S_API EResult SteamAPI_ISteamNetworkingSockets_SendMessageToConnection(ISteamNetworkingSockets *me, HSteamNetConnection c, const void *data, uint32 n, int flags, int64 *number) {
	SAY("%s: SendMessageToConnection %u, %u bytes (%08x), flags %d", who(me), c, n, sum(data, n), flags); *number = 0x1122334455667788ll; return n > 1000 ? k_EResultLimitExceeded : k_EResultOK;
}
S_API EResult SteamAPI_ISteamNetworkingSockets_GetConnectionRealTimeStatus(ISteamNetworkingSockets *me, HSteamNetConnection c, SteamNetConnectionRealTimeStatus_t *s, int lanes, SteamNetConnectionRealTimeLaneStatus_t *) {
	SAY("%s: GetConnectionRealTimeStatus %u, %d lanes", who(me), c, lanes);
	memset(s, 0x55, sizeof *s); s->m_cbPendingUnreliable = 100; s->m_cbPendingReliable = 1000; return k_EResultOK;
}
static int asked = 0, out_there = 0;
static SteamNetworkingMessage_t *message(HSteamNetConnection c, int n) {
	auto *m = (SteamNetworkingMessage_t *)calloc(1, sizeof(SteamNetworkingMessage_t)); m->m_conn = c; m->m_cbSize = n; m->m_pData = n ? malloc(n) : nullptr;
	for (int i = 0; i < n; i++) ((unsigned char *)m->m_pData)[i] = (unsigned char)(i * 7 + n);
	m->m_nMessageNumber = 5; m->m_identityPeer.SetSteamID64(BEN); m->m_nFlags = 8; out_there++; return m;
}
S_API int SteamAPI_ISteamNetworkingSockets_ReceiveMessagesOnPollGroup(ISteamNetworkingSockets *me, HSteamNetPollGroup g, SteamNetworkingMessage_t **into, int most) {
	SAY("%s: ReceiveMessagesOnPollGroup %u, at most %d", who(me), g, most);
	switch (++asked) {
	case 1: into[0] = message(11, 5); into[1] = message(12, 0); into[2] = message(11, 1200); return 3;
	case 3: into[0] = message(12, 1); into[1] = message(12, 2); into[2] = message(11, 3); return 3;
	case 4: return -1;
	default: return 0;
	}
}
S_API void SteamAPI_SteamNetworkingMessage_t_Release(SteamNetworkingMessage_t *m) {
	SAY("Release of %d bytes on %u, %d still out", m->m_cbSize, m->m_conn, --out_there);
	if (m->m_pData) { memset(m->m_pData, 0xEE, m->m_cbSize); free(m->m_pData); } memset((void *)m, 0xEE, sizeof *m); free(m);
}

// ---- Tickets ----
S_API HAuthTicket SteamAPI_ISteamUser_GetAuthSessionTicket(ISteamUser *me, void *into, int room, uint32 *size, const SteamNetworkingIdentity *whom) {
	char t[80]; shown(*whom, t); SAY("%s: GetAuthSessionTicket, room for %d, for (%s)", who(me), room, t); for (int i = 0; i < 234; i++) ((unsigned char *)into)[i] = (unsigned char)(i + 1); *size = 234; return 7;
}
S_API void SteamAPI_ISteamUser_CancelAuthTicket(ISteamUser *me, HAuthTicket t) { SAY("%s: CancelAuthTicket %u", who(me), t); }
S_API EBeginAuthSessionResult SteamAPI_ISteamUser_BeginAuthSession(ISteamUser *me, const void *t, int n, uint64_steamid id) { SAY("%s: BeginAuthSession, %d bytes (%08x), %llu", who(me), n, sum(t, n), ID(id)); return k_EBeginAuthSessionResultGameMismatch; }
S_API void SteamAPI_ISteamUser_EndAuthSession(ISteamUser *me, uint64_steamid id) { SAY("%s: EndAuthSession %llu", who(me), ID(id)); }

// ---- A server ----
S_API void SteamAPI_ISteamGameServer_SetProduct(ISteamGameServer *me, const char *t) { SAY("%s: SetProduct \"%s\"", who(me), t); }
S_API void SteamAPI_ISteamGameServer_SetGameDescription(ISteamGameServer *me, const char *t) { SAY("%s: SetGameDescription \"%s\"", who(me), t); }
S_API void SteamAPI_ISteamGameServer_SetDedicatedServer(ISteamGameServer *me, bool on) { SAY("%s: SetDedicatedServer %d", who(me), on); }
S_API void SteamAPI_ISteamGameServer_LogOnAnonymous(ISteamGameServer *me) { SAY("%s: LogOnAnonymous", who(me)); }
S_API bool SteamAPI_ISteamGameServer_BLoggedOn(ISteamGameServer *me) { SAY("%s: BLoggedOn", who(me)); return false; }
S_API uint64_steamid SteamAPI_ISteamGameServer_GetSteamID(ISteamGameServer *me) { SAY("%s: GetSteamID", who(me)); return 90071992547409921ull; }
S_API EBeginAuthSessionResult SteamAPI_ISteamGameServer_BeginAuthSession(ISteamGameServer *me, const void *t, int n, uint64_steamid id) { SAY("%s: BeginAuthSession, %d bytes (%08x), %llu", who(me), n, sum(t, n), ID(id)); return k_EBeginAuthSessionResultOK; }
S_API void SteamAPI_ISteamGameServer_EndAuthSession(ISteamGameServer *me, uint64_steamid id) { SAY("%s: EndAuthSession %llu", who(me), ID(id)); }
