import 'react-native-url-polyfill/auto';
import { Buffer } from 'buffer';
import process from 'process';

if (typeof globalThis.Buffer === 'undefined') {
  globalThis.Buffer = Buffer;
}

if (typeof globalThis.process === 'undefined') {
  globalThis.process = process;
} else {
  if (typeof globalThis.process.env === 'undefined') {
    globalThis.process.env = {} as NodeJS.ProcessEnv;
  }
  if (typeof globalThis.process.nextTick === 'undefined') {
    globalThis.process.nextTick = process.nextTick;
  }
}
