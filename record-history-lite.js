import * as sdk from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore-lite.js';
import { historyFor as createHistory } from './record-history-core.js?v=1';
export const historyFor = (...args) => createHistory(sdk, ...args);
