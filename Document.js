import { polyfillGetterSetter, polyfillMethod } from './utils.js';
import { adoptedStyleSheets } from './assets/adoptedStylesheets.js';
import { parseHTMLUnsafe } from './methods/dom.js';

polyfillGetterSetter(Document.prototype, 'adoptedStyleSheets', adoptedStyleSheets);
polyfillMethod(Document, 'parseHTMLUnsafe', parseHTMLUnsafe);

if (!('parsed' in Document.prototype)) {
	const cache = new Map();
	const readyStates = ['loading', 'interactive', 'complete'];

	const milestones = {
		parsed: { targetState: 'interactive', eventName: 'readystatechange', target: document },
		// contentLoaded: { targetState: 'interactive', eventName: 'DOMContentLoaded', target: document },
		loaded: { targetState: 'complete', eventName: 'load', target: document.defaultView ?? globalThis },
	};

	const create = prop => ({
		configurable: true,
		enumerable: true,
		get: () => cache.getOrInsertComputed(prop, () => new Promise(resolve => {
			const { targetState, eventName, target } = milestones[prop];
			const targetIndex = readyStates.indexOf(targetState);

			if (readyStates.indexOf(document.readyState) >= targetIndex) {
				resolve();
			} else if (eventName === 'readystatechange') {
				target.addEventListener(eventName, function handler(event) {
					if (readyStates.indexOf(document.readyState) >= targetIndex) {
						resolve();
						event.currentTarget.removeEventListener(event.type, handler);
					}
				}, { passive: true });
			} else {
				target.addEventListener(eventName, () => resolve(), { once: true });
			}
		})),
	});

	Object.defineProperties(Document.prototype, {
		parsed: create('parsed'),
		// Since no `readyState` properly corresponds, `loaded` is safer
		contentLoaded: create('loaded'),
		loaded: create('loaded'),
	});
}
