// Written by tools/steam/gen: a value into every field that Blood reads, by Valve's own names. expect.blood is its other half.
#include "fill.h"
int main(int, char **argv) {
  out = fopen(argv[1], "wb");
  for (int round = 0; round < 2; round++) {
  { Filled<CallbackMsg_t> x; put(x->m_hSteamUser, (unsigned long long)-2ll); put(x->m_iCallback, (unsigned long long)-3ll); put(x->m_pubParam, 18446744073709551612ull); put(x->m_cubParam, (unsigned long long)-5ll); }
  { Filled<SteamServersConnected_t> x;  }
  { Filled<SteamServerConnectFailure_t> x; put(x->m_eResult, (unsigned long long)-6ll); put(x->m_bStillRetrying, round); }
  { Filled<SteamServersDisconnected_t> x; put(x->m_eResult, (unsigned long long)-8ll); }
  { Filled<ClientGameServerDeny_t> x; put(x->m_uAppID, 4294967287ull); put(x->m_unGameServerIP, 4294967286ull); put(x->m_usGameServerPort, 65525ull); put(x->m_bSecure, 65524ull); put(x->m_uReason, 4294967283ull); }
  { Filled<IPCFailure_t> x; put(x->m_eFailureType, 242ull); }
  { Filled<LicensesUpdated_t> x;  }
  { Filled<ValidateAuthTicketResponse_t> x; put(x->m_SteamID, 18446744073709551601ull); put(x->m_eAuthSessionResponse, (unsigned long long)-16ll); put(x->m_OwnerSteamID, 18446744073709551599ull); }
  { Filled<MicroTxnAuthorizationResponse_t> x; put(x->m_unAppID, 4294967278ull); put(x->m_ulOrderID, 18446744073709551597ull); put(x->m_bAuthorized, 236ull); }
  { Filled<EncryptedAppTicketResponse_t> x; put(x->m_eResult, (unsigned long long)-21ll); }
  { Filled<GetAuthSessionTicketResponse_t> x; put(x->m_hAuthTicket, 4294967274ull); put(x->m_eResult, (unsigned long long)-23ll); }
  { Filled<GameWebCallback_t> x; letters(x->m_szURL, 24); }
  { Filled<StoreAuthURLResponse_t> x; letters(x->m_szURL, 25); }
  { Filled<MarketEligibilityResponse_t> x; put(x->m_bAllowed, round); put(x->m_eNotAllowedReason, (unsigned long long)-27ll); put(x->m_rtAllowedAtTime, 4294967268ull); put(x->m_cdaySteamGuardRequiredDays, (unsigned long long)-29ll); put(x->m_cdayNewDeviceCooldown, (unsigned long long)-30ll); }
  { Filled<DurationControl_t> x; put(x->m_eResult, (unsigned long long)-31ll); put(x->m_appid, 4294967264ull); put(x->m_bApplicable, round); put(x->m_csecsLast5h, (unsigned long long)-34ll); put(x->m_progress, (unsigned long long)-35ll); put(x->m_notification, (unsigned long long)-36ll); put(x->m_csecsToday, (unsigned long long)-37ll); put(x->m_csecsRemaining, (unsigned long long)-38ll); }
  { Filled<GetTicketForWebApiResponse_t> x; put(x->m_hAuthTicket, 4294967257ull); put(x->m_eResult, (unsigned long long)-40ll); put(x->m_cubTicket, (unsigned long long)-41ll); for (int i = 0; i < 2560; i++) put(x->m_rgubTicket[i], 42ull + i); }
  { Filled<PersonaStateChange_t> x; put(x->m_ulSteamID, 18446744073709551573ull); put(x->m_nChangeFlags, (unsigned long long)-44ll); }
  { Filled<GameOverlayActivated_t> x; put(x->m_bActive, 211ull); put(x->m_bUserInitiated, round); put(x->m_nAppID, 4294967249ull); put(x->m_dwOverlayPID, 4294967248ull); }
  { Filled<GameServerChangeRequested_t> x; letters(x->m_rgchServer, 49); letters(x->m_rgchPassword, 50); }
  { Filled<GameLobbyJoinRequested_t> x; put(x->m_steamIDLobby, 18446744073709551565ull); put(x->m_steamIDFriend, 18446744073709551564ull); }
  { Filled<AvatarImageLoaded_t> x; put(x->m_steamID, 18446744073709551563ull); put(x->m_iImage, (unsigned long long)-54ll); put(x->m_iWide, (unsigned long long)-55ll); put(x->m_iTall, (unsigned long long)-56ll); }
  { Filled<ClanOfficerListResponse_t> x; put(x->m_steamIDClan, 18446744073709551559ull); put(x->m_cOfficers, (unsigned long long)-58ll); put(x->m_bSuccess, 197ull); }
  { Filled<FriendRichPresenceUpdate_t> x; put(x->m_steamIDFriend, 18446744073709551556ull); put(x->m_nAppID, 4294967235ull); }
  { Filled<GameRichPresenceJoinRequested_t> x; put(x->m_steamIDFriend, 18446744073709551554ull); letters(x->m_rgchConnect, 63); }
  { Filled<GameConnectedClanChatMsg_t> x; put(x->m_steamIDClanChat, 18446744073709551552ull); put(x->m_steamIDUser, 18446744073709551551ull); put(x->m_iMessageID, (unsigned long long)-66ll); }
  { Filled<GameConnectedChatJoin_t> x; put(x->m_steamIDClanChat, 18446744073709551549ull); put(x->m_steamIDUser, 18446744073709551548ull); }
  { Filled<GameConnectedChatLeave_t> x; put(x->m_steamIDClanChat, 18446744073709551547ull); put(x->m_steamIDUser, 18446744073709551546ull); put(x->m_bKicked, round); put(x->m_bDropped, round); }
  { Filled<DownloadClanActivityCountsResult_t> x; put(x->m_bSuccess, round); }
  { Filled<JoinClanChatRoomCompletionResult_t> x; put(x->m_steamIDClanChat, 18446744073709551542ull); put(x->m_eChatRoomEnterResponse, (unsigned long long)-75ll); }
  { Filled<GameConnectedFriendChatMsg_t> x; put(x->m_steamIDUser, 18446744073709551540ull); put(x->m_iMessageID, (unsigned long long)-77ll); }
  { Filled<FriendsGetFollowerCount_t> x; put(x->m_eResult, (unsigned long long)-78ll); put(x->m_steamID, 18446744073709551537ull); put(x->m_nCount, (unsigned long long)-80ll); }
  { Filled<FriendsIsFollowing_t> x; put(x->m_eResult, (unsigned long long)-81ll); put(x->m_steamID, 18446744073709551534ull); put(x->m_bIsFollowing, round); }
  { Filled<FriendsEnumerateFollowingList_t> x; put(x->m_eResult, (unsigned long long)-84ll); for (int i = 0; i < 50; i++) put(x->m_rgSteamID[i], 85ull + i); put(x->m_nResultsReturned, (unsigned long long)-86ll); put(x->m_nTotalResultCount, (unsigned long long)-87ll); }
  { Filled<SetPersonaNameResponse_t> x; put(x->m_bSuccess, round); put(x->m_bLocalSuccess, round); put(x->m_result, (unsigned long long)-90ll); }
  { Filled<UnreadChatMessagesChanged_t> x;  }
  { Filled<OverlayBrowserProtocolNavigation_t> x; letters(x->rgchURI, 91); }
  { Filled<EquippedProfileItemsChanged_t> x; put(x->m_steamID, 18446744073709551524ull); }
  { Filled<EquippedProfileItems_t> x; put(x->m_eResult, (unsigned long long)-93ll); put(x->m_steamID, 18446744073709551522ull); put(x->m_bHasAnimatedAvatar, round); put(x->m_bHasAvatarFrame, round); put(x->m_bHasProfileModifier, round); put(x->m_bHasProfileBackground, round); put(x->m_bHasMiniProfileBackground, round); put(x->m_bFromCache, round); }
  { Filled<IPCountry_t> x;  }
  { Filled<LowBatteryPower_t> x; put(x->m_nMinutesBatteryLeft, 255ull); }
  { Filled<SteamAPICallCompleted_t> x; put(x->m_hAsyncCall, 18446744073709551614ull); put(x->m_iCallback, (unsigned long long)-3ll); put(x->m_cubParam, 4294967292ull); }
  { Filled<SteamShutdown_t> x;  }
  { Filled<CheckFileSignature_t> x; put(x->m_eCheckFileSignature, (unsigned long long)-5ll); }
  { Filled<GamepadTextInputDismissed_t> x; put(x->m_bSubmitted, round); put(x->m_unSubmittedText, 4294967289ull); put(x->m_unAppID, 4294967288ull); }
  { Filled<AppResumingFromSuspend_t> x;  }
  { Filled<FloatingGamepadTextInputDismissed_t> x;  }
  { Filled<FilterTextDictionaryChanged_t> x; put(x->m_eLanguage, (unsigned long long)-9ll); }
  { Filled<FavoritesListChanged_t> x; put(x->m_nIP, 4294967286ull); put(x->m_nQueryPort, 4294967285ull); put(x->m_nConnPort, 4294967284ull); put(x->m_nAppID, 4294967283ull); put(x->m_nFlags, 4294967282ull); put(x->m_bAdd, round); put(x->m_unAccountId, 4294967280ull); }
  { Filled<LobbyInvite_t> x; put(x->m_ulSteamIDUser, 18446744073709551599ull); put(x->m_ulSteamIDLobby, 18446744073709551598ull); put(x->m_ulGameID, 18446744073709551597ull); }
  { Filled<LobbyEnter_t> x; put(x->m_ulSteamIDLobby, 18446744073709551596ull); put(x->m_rgfChatPermissions, 4294967275ull); put(x->m_bLocked, round); put(x->m_EChatRoomEnterResponse, 4294967273ull); }
  { Filled<LobbyDataUpdate_t> x; put(x->m_ulSteamIDLobby, 18446744073709551592ull); put(x->m_ulSteamIDMember, 18446744073709551591ull); put(x->m_bSuccess, 230ull); }
  { Filled<LobbyChatUpdate_t> x; put(x->m_ulSteamIDLobby, 18446744073709551589ull); put(x->m_ulSteamIDUserChanged, 18446744073709551588ull); put(x->m_ulSteamIDMakingChange, 18446744073709551587ull); put(x->m_rgfChatMemberStateChange, 4294967266ull); }
  { Filled<LobbyChatMsg_t> x; put(x->m_ulSteamIDLobby, 18446744073709551585ull); put(x->m_ulSteamIDUser, 18446744073709551584ull); put(x->m_eChatEntryType, 223ull); put(x->m_iChatID, 4294967262ull); }
  { Filled<LobbyGameCreated_t> x; put(x->m_ulSteamIDLobby, 18446744073709551581ull); put(x->m_ulSteamIDGameServer, 18446744073709551580ull); put(x->m_unIP, 4294967259ull); put(x->m_usPort, 65498ull); }
  { Filled<LobbyMatchList_t> x; put(x->m_nLobbiesMatching, 4294967257ull); }
  { Filled<LobbyKicked_t> x; put(x->m_ulSteamIDLobby, 18446744073709551576ull); put(x->m_ulSteamIDAdmin, 18446744073709551575ull); put(x->m_bKickedDueToDisconnect, 214ull); }
  { Filled<LobbyCreated_t> x; put(x->m_eResult, (unsigned long long)-43ll); put(x->m_ulSteamIDLobby, 18446744073709551572ull); }
  { Filled<PSNGameBootInviteResult_t> x; put(x->m_bGameBootInviteExists, round); put(x->m_steamIDLobby, 18446744073709551570ull); }
  { Filled<FavoritesListAccountsUpdated_t> x; put(x->m_eResult, (unsigned long long)-47ll); }
  { Filled<JoinPartyCallback_t> x; put(x->m_eResult, (unsigned long long)-48ll); put(x->m_ulBeaconID, 18446744073709551567ull); put(x->m_SteamIDBeaconOwner, 18446744073709551566ull); letters(x->m_rgchConnectString, 51); }
  { Filled<CreateBeaconCallback_t> x; put(x->m_eResult, (unsigned long long)-52ll); put(x->m_ulBeaconID, 18446744073709551563ull); }
  { Filled<ReservationNotificationCallback_t> x; put(x->m_ulBeaconID, 18446744073709551562ull); put(x->m_steamIDJoiner, 18446744073709551561ull); }
  { Filled<ChangeNumOpenSlotsCallback_t> x; put(x->m_eResult, (unsigned long long)-56ll); }
  { Filled<AvailableBeaconLocationsUpdated_t> x;  }
  { Filled<ActiveBeaconsUpdated_t> x;  }
  { Filled<UserStatsReceived_t> x; put(x->m_nGameID, 18446744073709551559ull); put(x->m_eResult, (unsigned long long)-58ll); put(x->m_steamIDUser, 18446744073709551557ull); }
  { Filled<UserStatsStored_t> x; put(x->m_nGameID, 18446744073709551556ull); put(x->m_eResult, (unsigned long long)-61ll); }
  { Filled<UserAchievementStored_t> x; put(x->m_nGameID, 18446744073709551554ull); put(x->m_bGroupAchievement, round); letters(x->m_rgchAchievementName, 64); put(x->m_nCurProgress, 4294967231ull); put(x->m_nMaxProgress, 4294967230ull); }
  { Filled<LeaderboardFindResult_t> x; put(x->m_hSteamLeaderboard, 18446744073709551549ull); put(x->m_bLeaderboardFound, 188ull); }
  { Filled<LeaderboardScoresDownloaded_t> x; put(x->m_hSteamLeaderboard, 18446744073709551547ull); put(x->m_hSteamLeaderboardEntries, 18446744073709551546ull); put(x->m_cEntryCount, (unsigned long long)-71ll); }
  { Filled<LeaderboardScoreUploaded_t> x; put(x->m_bSuccess, 184ull); put(x->m_hSteamLeaderboard, 18446744073709551543ull); put(x->m_nScore, (unsigned long long)-74ll); put(x->m_bScoreChanged, 181ull); put(x->m_nGlobalRankNew, (unsigned long long)-76ll); put(x->m_nGlobalRankPrevious, (unsigned long long)-77ll); }
  { Filled<NumberOfCurrentPlayers_t> x; put(x->m_bSuccess, 178ull); put(x->m_cPlayers, (unsigned long long)-79ll); }
  { Filled<UserStatsUnloaded_t> x; put(x->m_steamIDUser, 18446744073709551536ull); }
  { Filled<UserAchievementIconFetched_t> x; put(x->m_nGameID, 18446744073709551535ull); letters(x->m_rgchAchievementName, 82); put(x->m_bAchieved, round); put(x->m_nIconHandle, (unsigned long long)-84ll); }
  { Filled<GlobalAchievementPercentagesReady_t> x; put(x->m_nGameID, 18446744073709551531ull); put(x->m_eResult, (unsigned long long)-86ll); }
  { Filled<LeaderboardUGCSet_t> x; put(x->m_eResult, (unsigned long long)-87ll); put(x->m_hSteamLeaderboard, 18446744073709551528ull); }
  { Filled<PS3TrophiesInstalled_t> x; put(x->m_nGameID, 18446744073709551527ull); put(x->m_eResult, (unsigned long long)-90ll); put(x->m_ulRequiredDiskSpace, 18446744073709551525ull); }
  { Filled<GlobalStatsReceived_t> x; put(x->m_nGameID, 18446744073709551524ull); put(x->m_eResult, (unsigned long long)-93ll); }
  { Filled<DlcInstalled_t> x; put(x->m_nAppID, 4294967202ull); }
  { Filled<NewUrlLaunchParameters_t> x;  }
  { Filled<AppProofOfPurchaseKeyResponse_t> x; put(x->m_eResult, (unsigned long long)-95ll); put(x->m_nAppID, 4294967200ull); put(x->m_cchKeyLength, 4294967199ull); letters(x->m_rgchKey, 98); }
  { Filled<FileDetailsResult_t> x; put(x->m_eResult, (unsigned long long)-99ll); put(x->m_ulFileSize, 18446744073709551516ull); for (int i = 0; i < 20; i++) put(x->m_FileSHA[i], 1ull + i); put(x->m_unFlags, 4294967294ull); }
  { Filled<TimedTrialStatus_t> x; put(x->m_unAppID, 4294967293ull); put(x->m_bIsOffline, round); put(x->m_unSecondsAllowed, 4294967291ull); put(x->m_unSecondsPlayed, 4294967290ull); }
  { Filled<P2PSessionRequest_t> x; put(x->m_steamIDRemote, 18446744073709551609ull); }
  { Filled<P2PSessionConnectFail_t> x; put(x->m_steamIDRemote, 18446744073709551608ull); put(x->m_eP2PSessionError, 247ull); }
  { Filled<SocketStatusCallback_t> x; put(x->m_hSocket, 4294967286ull); put(x->m_hListenSocket, 4294967285ull); put(x->m_steamIDRemote, 18446744073709551604ull); put(x->m_eSNetSocketState, (unsigned long long)-13ll); }
  { Filled<SteamNetworkingMessagesSessionRequest_t> x; put(x->m_identityRemote.m_eType, (unsigned long long)-15ll); put(x->m_identityRemote.m_cbSize, (unsigned long long)-16ll); for (int i = 0; i < 128; i++) put(x->m_identityRemote.m_szUnknownRawString[i], 17ull + i); }
  { Filled<SteamNetworkingMessagesSessionFailed_t> x; put(x->m_info.m_identityRemote.m_eType, (unsigned long long)-20ll); put(x->m_info.m_identityRemote.m_cbSize, (unsigned long long)-21ll); for (int i = 0; i < 128; i++) put(x->m_info.m_identityRemote.m_szUnknownRawString[i], 22ull + i); put(x->m_info.m_nUserData, (unsigned long long)-1099511627799ll); put(x->m_info.m_hListenSocket, 4294967272ull); for (int i = 0; i < 16; i++) put(x->m_info.m_addrRemote.m_ipv6[i], 26ull + i); put(x->m_info.m_addrRemote.m_port, 65509ull); put(x->m_info.m_idPOPRemote, 4294967268ull); put(x->m_info.m_idPOPRelay, 4294967267ull); put(x->m_info.m_eState, (unsigned long long)-30ll); put(x->m_info.m_eEndReason, (unsigned long long)-31ll); letters(x->m_info.m_szEndDebug, 32); letters(x->m_info.m_szConnectionDescription, 33); put(x->m_info.m_nFlags, (unsigned long long)-34ll); }
  { Filled<SteamNetConnectionStatusChangedCallback_t> x; put(x->m_hConn, 4294967261ull); put(x->m_info.m_identityRemote.m_eType, (unsigned long long)-38ll); put(x->m_info.m_identityRemote.m_cbSize, (unsigned long long)-39ll); for (int i = 0; i < 128; i++) put(x->m_info.m_identityRemote.m_szUnknownRawString[i], 40ull + i); put(x->m_info.m_nUserData, (unsigned long long)-1099511627817ll); put(x->m_info.m_hListenSocket, 4294967254ull); for (int i = 0; i < 16; i++) put(x->m_info.m_addrRemote.m_ipv6[i], 44ull + i); put(x->m_info.m_addrRemote.m_port, 65491ull); put(x->m_info.m_idPOPRemote, 4294967250ull); put(x->m_info.m_idPOPRelay, 4294967249ull); put(x->m_info.m_eState, (unsigned long long)-48ll); put(x->m_info.m_eEndReason, (unsigned long long)-49ll); letters(x->m_info.m_szEndDebug, 50); letters(x->m_info.m_szConnectionDescription, 51); put(x->m_info.m_nFlags, (unsigned long long)-52ll); put(x->m_eOldState, (unsigned long long)-53ll); }
  { Filled<SteamNetAuthenticationStatus_t> x; put(x->m_eAvail, (unsigned long long)-54ll); letters(x->m_debugMsg, 55); }
  { Filled<SteamRelayNetworkStatus_t> x; put(x->m_eAvail, (unsigned long long)-56ll); put(x->m_bPingMeasurementInProgress, (unsigned long long)-57ll); put(x->m_eAvailNetworkConfig, (unsigned long long)-58ll); put(x->m_eAvailAnyRelay, (unsigned long long)-59ll); letters(x->m_debugMsg, 60); }
  { Filled<GSClientApprove_t> x; put(x->m_SteamID, 18446744073709551555ull); put(x->m_OwnerSteamID, 18446744073709551554ull); }
  { Filled<GSClientDeny_t> x; put(x->m_SteamID, 18446744073709551553ull); put(x->m_eDenyReason, (unsigned long long)-64ll); letters(x->m_rgchOptionalText, 65); }
  { Filled<GSClientKick_t> x; put(x->m_SteamID, 18446744073709551550ull); put(x->m_eDenyReason, (unsigned long long)-67ll); }
  { Filled<GSClientAchievementStatus_t> x; put(x->m_SteamID, 18446744073709551548ull); letters(x->m_pchAchievement, 69); put(x->m_bUnlocked, round); }
  { Filled<GSPolicyResponse_t> x; put(x->m_bSecure, 185ull); }
  { Filled<GSGameplayStats_t> x; put(x->m_eResult, (unsigned long long)-72ll); put(x->m_nRank, (unsigned long long)-73ll); put(x->m_unTotalConnects, 4294967222ull); put(x->m_unTotalMinutesPlayed, 4294967221ull); }
  { Filled<GSClientGroupStatus_t> x; put(x->m_SteamIDUser, 18446744073709551540ull); put(x->m_SteamIDGroup, 18446744073709551539ull); put(x->m_bMember, round); put(x->m_bOfficer, round); }
  { Filled<GSReputation_t> x; put(x->m_eResult, (unsigned long long)-80ll); put(x->m_unReputationScore, 4294967215ull); put(x->m_bBanned, round); put(x->m_unBannedIP, 4294967213ull); put(x->m_usBannedPort, 65452ull); put(x->m_ulBannedGameID, 18446744073709551531ull); put(x->m_unBanExpires, 4294967210ull); }
  { Filled<AssociateWithClanResult_t> x; put(x->m_eResult, (unsigned long long)-87ll); }
  { Filled<ComputeNewPlayerCompatibilityResult_t> x; put(x->m_eResult, (unsigned long long)-88ll); put(x->m_cPlayersThatDontLikeCandidate, (unsigned long long)-89ll); put(x->m_cPlayersThatCandidateDoesntLike, (unsigned long long)-90ll); put(x->m_cClanPlayersThatDontLikeCandidate, (unsigned long long)-91ll); put(x->m_SteamIDCandidate, 18446744073709551524ull); }
  { Filled<SteamNetworkingFakeIPResult_t> x; put(x->m_eResult, (unsigned long long)-93ll); put(x->m_identity.m_eType, (unsigned long long)-95ll); put(x->m_identity.m_cbSize, (unsigned long long)-96ll); for (int i = 0; i < 128; i++) put(x->m_identity.m_szUnknownRawString[i], 97ull + i); put(x->m_unIP, 4294967198ull); for (int i = 0; i < 8; i++) put(x->m_unPorts[i], 99ull + i); }
  { Filled<SteamIPAddress_t> x; for (int i = 0; i < 16; i++) put(x->m_rgubIPv6[i], 100ull + i); put(x->m_eType, (unsigned long long)-1ll); }
  { Filled<FriendGameInfo_t> x; put(x->m_gameID, 18446744073709551614ull); put(x->m_unGameIP, 4294967293ull); put(x->m_usGamePort, 65532ull); put(x->m_usQueryPort, 65531ull); put(x->m_steamIDLobby, 18446744073709551610ull); }
  { Filled<SteamPartyBeaconLocation_t> x; put(x->m_eType, (unsigned long long)-7ll); put(x->m_ulLocationID, 18446744073709551608ull); }
  { Filled<LeaderboardEntry_t> x; put(x->m_steamIDUser, 18446744073709551607ull); put(x->m_nGlobalRank, (unsigned long long)-10ll); put(x->m_nScore, (unsigned long long)-11ll); put(x->m_cDetails, (unsigned long long)-12ll); put(x->m_hUGC, 18446744073709551603ull); }
  { Filled<SteamNetworkingIPAddr> x; for (int i = 0; i < 16; i++) put(x->m_ipv6[i], 14ull + i); put(x->m_port, 65521ull); }
  { Filled<SteamNetworkingIdentity> x; put(x->m_eType, (unsigned long long)-16ll); put(x->m_cbSize, (unsigned long long)-17ll); for (int i = 0; i < 128; i++) put(x->m_szUnknownRawString[i], 18ull + i); }
  { Filled<SteamNetConnectionInfo_t> x; put(x->m_identityRemote.m_eType, (unsigned long long)-20ll); put(x->m_identityRemote.m_cbSize, (unsigned long long)-21ll); for (int i = 0; i < 128; i++) put(x->m_identityRemote.m_szUnknownRawString[i], 22ull + i); put(x->m_nUserData, (unsigned long long)-1099511627799ll); put(x->m_hListenSocket, 4294967272ull); for (int i = 0; i < 16; i++) put(x->m_addrRemote.m_ipv6[i], 26ull + i); put(x->m_addrRemote.m_port, 65509ull); put(x->m_idPOPRemote, 4294967268ull); put(x->m_idPOPRelay, 4294967267ull); put(x->m_eState, (unsigned long long)-30ll); put(x->m_eEndReason, (unsigned long long)-31ll); letters(x->m_szEndDebug, 32); letters(x->m_szConnectionDescription, 33); put(x->m_nFlags, (unsigned long long)-34ll); }
  { Filled<SteamNetConnectionRealTimeStatus_t> x; put(x->m_eState, (unsigned long long)-35ll); put(x->m_nPing, (unsigned long long)-36ll); x->m_flConnectionQualityLocal = 37.5f; x->m_flConnectionQualityRemote = 38.5f; x->m_flOutPacketsPerSec = 39.5f; x->m_flOutBytesPerSec = 40.5f; x->m_flInPacketsPerSec = 41.5f; x->m_flInBytesPerSec = 42.5f; put(x->m_nSendRateBytesPerSecond, (unsigned long long)-43ll); put(x->m_cbPendingUnreliable, (unsigned long long)-44ll); put(x->m_cbPendingReliable, (unsigned long long)-45ll); put(x->m_cbSentUnackedReliable, (unsigned long long)-46ll); put(x->m_usecQueueTime, (unsigned long long)-1099511627823ll); }
  { Filled<SteamNetConnectionRealTimeLaneStatus_t> x; put(x->m_cbPendingUnreliable, (unsigned long long)-48ll); put(x->m_cbPendingReliable, (unsigned long long)-49ll); put(x->m_cbSentUnackedReliable, (unsigned long long)-50ll); put(x->m_usecQueueTime, (unsigned long long)-1099511627827ll); }
  { Filled<SteamNetworkingMessage_t> x; put(x->m_pData, 18446744073709551564ull); put(x->m_cbSize, (unsigned long long)-53ll); put(x->m_conn, 4294967242ull); put(x->m_identityPeer.m_eType, (unsigned long long)-56ll); put(x->m_identityPeer.m_cbSize, (unsigned long long)-57ll); for (int i = 0; i < 128; i++) put(x->m_identityPeer.m_szUnknownRawString[i], 58ull + i); put(x->m_nConnUserData, (unsigned long long)-1099511627835ll); put(x->m_usecTimeReceived, (unsigned long long)-1099511627836ll); put(x->m_nMessageNumber, (unsigned long long)-1099511627837ll); put(x->m_nChannel, (unsigned long long)-62ll); put(x->m_nFlags, (unsigned long long)-63ll); put(x->m_nUserData, (unsigned long long)-1099511627840ll); put(x->m_idxLane, 65471ull); }
  { Filled<SteamNetworkPingLocation_t> x; for (int i = 0; i < 512; i++) put(x->m_data[i], 66ull + i); }
  { Filled<SteamNetworkingConfigValue_t> x; put(x->m_eValue, (unsigned long long)-67ll); put(x->m_eDataType, (unsigned long long)-68ll); put(x->m_val.m_int64, (unsigned long long)-1099511627845ll); }
  }
  accounts();
  return fclose(out);
}
