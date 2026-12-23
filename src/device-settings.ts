import type { WikiJsPublisherSettings } from './settings';

/**
 * Settings kept on each device (Obsidian's vault-specific localStorage) instead of the plugin's data.json,
 * which file sync tools copy to every device. A device on a limited connection can keep automatic push
 * off while the others push; the queue is the device's own work, and changes too often to sync.
 */
export const DEVICE_SETTING_KEYS = ['autoPush', 'autoPushDelay', 'autoPushQueue'] as const;

export type DeviceSettingKey = (typeof DEVICE_SETTING_KEYS)[number];
export type DeviceSettings = Partial<Pick<WikiJsPublisherSettings, DeviceSettingKey>>;

/** Reads one stored device value: null when this device has none yet. */
export type DeviceReader = (key: DeviceSettingKey) => unknown;

/**
 * Merges the synced data with this device's values. A device without a value of its own takes the one
 * still in data.json (written before these settings moved), so nothing changes when upgrading.
 * `migrate` lists the device values data.json still holds: save once to move them out of it.
 */
export function mergeDeviceSettings(
	defaults: WikiJsPublisherSettings,
	data: Partial<WikiJsPublisherSettings>,
	read: DeviceReader,
): { settings: WikiJsPublisherSettings; migrate: boolean } {
	const settings: WikiJsPublisherSettings = { ...defaults, ...data };
	const device: Record<string, unknown> = {};
	for (const key of DEVICE_SETTING_KEYS) {
		const value = read(key);
		if (value !== null && value !== undefined) device[key] = value;
	}
	Object.assign(settings, device as DeviceSettings);
	return { settings, migrate: DEVICE_SETTING_KEYS.some((key) => key in data) };
}

/** Splits the settings into what goes to data.json (synced) and what stays on this device. */
export function splitDeviceSettings(settings: WikiJsPublisherSettings): {
	shared: Partial<WikiJsPublisherSettings>;
	device: DeviceSettings;
} {
	const shared: Partial<WikiJsPublisherSettings> = { ...settings };
	const device: DeviceSettings = {};
	for (const key of DEVICE_SETTING_KEYS) {
		(device as Record<string, unknown>)[key] = settings[key];
		delete shared[key];
	}
	return { shared, device };
}
