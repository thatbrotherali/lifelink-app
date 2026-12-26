import { t, type Tool } from '@/core';
import { albumPath, albums } from './music/catalogue';
import { close, playFrom } from './music/player';
import { closeRadio, stations, tune } from './radio/radio';

const stationNames = stations.map((s) => s.name);
export const tools: Tool[] = [
  {
    name: 'play_radio',
    description: `Plays a live radio station. Stations: ${stations.map((s) => `${s.name} (${t(`create.radio.about.${s.id}`)})`).join('; ')}`,
    input: { type: 'object', properties: { station: { type: 'string', enum: stationNames } }, required: ['station'] },
    confirm({ station }) {
      const s = stations.find((x) => x.name === station);
      return s && t('create.tool.radio', { station: s.name, who: s.from });
    },
    async run({ station }) {
      const s = stations.find((x) => x.name === station);
      if (!s) return { text: `There is no such station. There are: ${stationNames.join(', ')}.` };
      tune(s);
      return { text: `${s.name} is starting.`, links: [{ title: s.name, detail: t('create.radio'), to: '/create/radio' }] };
    },
  },
  {
    name: 'play_album',
    description: `Plays an album by the maker of LifeLink. Albums: ${albums.map((a) => a.title).join('; ')}`,
    input: { type: 'object', properties: { album: { type: 'string', enum: albums.map((a) => a.title) } }, required: ['album'] },
    confirm({ album }) {
      const a = albums.find((x) => x.title === album);
      return a && t('create.tool.album', { album: a.title });
    },
    async run({ album }) {
      const a = albums.find((x) => x.title === album);
      if (!a) return { text: 'There is no such album.' };
      playFrom(a, a.tracks[0]!.track);
      return { text: `${a.title} is starting.`, links: [{ title: a.title, detail: t('create.name'), to: albumPath(a) }] };
    },
  },
  {
    name: 'stop_sound',
    description: 'Stops the music or the radio.',
    input: { type: 'object', properties: {} },
    async run() {
      close();
      closeRadio();
      return { text: 'Stopped.' };
    },
  },
];
