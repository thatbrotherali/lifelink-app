/** The public face of the core. Modules import from '@/core' only, not from files inside it. */
export {
  alerts,
  emergencyNumber,
  type AlertChannel,
  type AlertDelivery,
  type AlertPerson,
  type ChannelState,
} from './alerts';
export { circle, useCircle, type Circle, type CirclePerson } from './circle';
export { buildContactCode, parseContactCode, type ContactCode } from './contactCode';
export { buildExport, deleteEverything, registerModuleData, type ExportFile } from './data';
export {
  formatDate,
  formatNumber,
  getLanguage,
  LANGUAGES,
  registerStrings,
  t,
  type Params,
  type StringTable,
  type Translate,
} from './i18n';
export { noteActivity } from './idleLock';
export {
  useAccount,
  useChannelState,
  useEmergencyGuessed,
  useEmergencyNumber,
  useProfile,
  useQuiet,
  useSettings,
  useStore,
  useT,
  useVaultStatus,
  type StoreState,
} from './react';
export {
  AVATAR_COLOURS,
  initials,
  session,
  type AccountProvider,
  type AccountState,
  type AvatarColour,
  type Profile,
} from './session';
export { claimSound, interruptSound, onSoundInterruption, soundInterruption, type Interruption } from './sound';
export { LOCK_TIMES, settings, TEXT_SIZES, type Settings } from './settings';
export { allFindables, allTools, conversation, registerAbilities, type Tool, type ToolResult } from './tools';
export { memberPlace, type Where } from './place';
export { addDays, FIT_DAYS, fitNow, isCurrent, isoDay, readyNow, registerReady, stillNeeded, type Fit, type Held, type Ready } from './ready';
export { RECORD_AREAS, recordFacts, registerRecord, type RecordArea, type RecordFact } from './record';
export { urgencyOf, type Urgency } from './urgent';
export { registerResume, resumes, sortResumes, type Resume } from './resume';
export { answerFor, bestMatches, type Found } from './lookup';
export { FIRST_NEEDS, NEEDS, type Need } from './needs';
export type { AreaName, Findable, LifeLinkModule, ModuleRoute } from './module';
export { getStore, type Store, type StoreDeclarations, type StoreEntry, type StorePrivacy } from './storage';
export { MIN_PASSCODE_LENGTH, vault, VaultError, type DeviceSecret, type VaultStatus } from './vault';
