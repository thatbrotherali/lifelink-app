import type { StringTable } from '@/core/i18n';

export const appStrings: StringTable = {
  en: {
    'app.home': 'Home',
    'app.more': 'More',
    'app.moreIntro': 'Everything else in LifeLink.',
    'app.sos': 'SOS',
    'app.skip': 'Skip to content',
    'app.nav': 'Main',
    'app.me': 'Me: {name}',
    'app.offline': 'You are offline. Everything saved on this device still opens.',
    'app.update.title': 'A new version of LifeLink is ready',
    'app.update.body': 'Updating takes a moment and closes what is open. Your data stays.',
    'app.update.now': 'Update now',
    'app.update.later': 'Later',
    'app.error.title': '{name} has stopped working',
    'app.error.body': 'The rest of LifeLink still works, and what you saved is still on this device.',
    'app.error.card': '{name} could not show its summary.',
    'app.error.details': 'Technical details',
    'app.notFound.title': 'There is no page here',
    'app.notFound.body': 'The address may be old or mistyped.',
    'app.boot.title': 'LifeLink cannot open its storage',
    'app.boot.body':
      'The browser is not letting LifeLink keep data on this device. This happens in some private windows, or when the device is full. Open LifeLink in a normal window, or free some space, then try again.',

    'app.welcome.title': 'One place that belongs to you',
    'app.welcome.body':
      'LifeLink is for staying in touch, learning, enjoying yourself and looking after your wellbeing. Ads and selling stay in Market, apart from everything else.',
    'app.welcome.prototype': 'This is an early test version. Some parts are still being built, and they say so.',
    'app.welcome.start': 'Get started',
    'app.welcome.nameTitle': 'What should we call you?',
    'app.welcome.nameBody': 'No email address or phone number is needed. You can change this later.',
    'app.welcome.name': 'Your name',
    'app.welcome.nameHint': 'A first name or nickname is fine.',
    'app.welcome.nameError': 'Type a name to continue.',
    'app.welcome.saveError': 'Your name could not be saved on this device. Free some space and try again.',
    'app.welcome.passTitle': 'Protect your private notes',
    'app.welcome.passBody':
      'A passcode encrypts private entries, such as wellbeing notes, on this device. You can skip this and set one later in Settings.',
    'app.welcome.passSet': 'Set passcode and finish',
    'app.welcome.skip': 'Skip for now',
    'app.welcome.unavailable': 'Go to Home',
    'app.welcome.return': 'Back to setting up',
    'app.welcome.step': 'Step {step} of 2',
  },
};
