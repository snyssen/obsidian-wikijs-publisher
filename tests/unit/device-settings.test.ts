import { describe, expect, it } from 'vitest';
import { mergeDeviceSettings, splitDeviceSettings } from '../../src/device-settings';
import type { WikiJsPublisherSettings } from '../../src/settings';

const defaults: WikiJsPublisherSettings = {
	wikiUrl: '',
	apiTokenSecret: '',
	apiVersion: 'auto',
	locale: '',
	defaultDestination: '',
	attachmentFolder: 'attachments',
	publishProperty: 'publish-to-wikijs',
	followMoves: true,
	autoPush: false,
	autoPushDelay: 10,
};

describe('device settings', () => {
	it("prefers this device's values over the synced ones", () => {
		const local: Record<string, unknown> = { autoPush: false, autoPushDelay: 60 };
		const { settings, migrate } = mergeDeviceSettings(
			defaults,
			{ wikiUrl: 'http://wiki', autoPush: true },
			(key) => local[key] ?? null,
		);
		expect(settings).toMatchObject({ wikiUrl: 'http://wiki', autoPush: false, autoPushDelay: 60 });
		expect(migrate).toBe(true);
	});

	it('takes the synced values on a device without its own (upgrade)', () => {
		const { settings } = mergeDeviceSettings(defaults, { autoPush: true, autoPushQueue: ['a.md'] }, () => null);
		expect(settings).toMatchObject({ autoPush: true, autoPushDelay: 10, autoPushQueue: ['a.md'] });
	});

	it('has nothing to migrate once data.json holds no device value', () => {
		const { settings, migrate } = mergeDeviceSettings(defaults, { wikiUrl: 'http://wiki' }, () => null);
		expect(settings.autoPush).toBe(false);
		expect(migrate).toBe(false);
	});

	it('keeps device values out of the synced data', () => {
		const { shared, device } = splitDeviceSettings({ ...defaults, autoPush: true, autoPushQueue: ['a.md'] });
		expect(shared).not.toHaveProperty('autoPush');
		expect(shared).not.toHaveProperty('autoPushDelay');
		expect(shared).not.toHaveProperty('autoPushQueue');
		expect(shared.wikiUrl).toBe('');
		expect(device).toEqual({ autoPush: true, autoPushDelay: 10, autoPushQueue: ['a.md'] });
	});
});
