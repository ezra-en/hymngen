import type { icoHymn } from '@/lib/songbook/types';

const DB_NAME = 'hymnCache';
const STORE_NAME = 'recentHymns';
const MAX_RECENT = 5;

/** Only the number and recency are stored; the Hymn itself comes from the Songbook. */
interface StoredRecent {
	number: number;
	timestamp: number;
}

function request<T>(req: IDBRequest<T>): Promise<T> {
	return new Promise((resolve, reject) => {
		req.onsuccess = () => resolve(req.result);
		req.onerror = () => reject(req.error);
	});
}

function txComplete(tx: IDBTransaction): Promise<void> {
	return new Promise((resolve, reject) => {
		tx.oncomplete = () => resolve();
		tx.onerror = () => reject(tx.error);
		tx.onabort = () => reject(tx.error);
	});
}

function initDB(): Promise<IDBDatabase> {
	return new Promise((resolve, reject) => {
		const req = indexedDB.open(DB_NAME, 1);

		req.onerror = () => reject(req.error);
		req.onsuccess = () => resolve(req.result);

		req.onupgradeneeded = (event) => {
			const db = (event.target as IDBOpenDBRequest).result;
			if (!db.objectStoreNames.contains(STORE_NAME)) {
				const store = db.createObjectStore(STORE_NAME, { keyPath: 'number' });
				store.createIndex('timestamp', 'timestamp', { unique: false });
			}
		};
	});
}

const isAvailable = () => typeof indexedDB !== 'undefined';

/**
 * Record a Hymn selection, evicting the oldest entry past the limit.
 * Call this at the selection seam only — never from a derivation.
 */
export async function recordRecent(hymn: icoHymn): Promise<void> {
	if (!isAvailable()) return;

	const db = await initDB();
	const tx = db.transaction(STORE_NAME, 'readwrite');
	const store = tx.objectStore(STORE_NAME);

	await request(store.put({ number: hymn.number, timestamp: Date.now() }));

	const count = await request(store.count());
	if (count > MAX_RECENT) {
		const oldest = await request(
			store.index('timestamp').getAllKeys(undefined, count - MAX_RECENT)
		);
		for (const key of oldest) store.delete(key);
	}

	await txComplete(tx);
	db.close();
}

/** List recent Hymn numbers, most recent first. Pure read — no writes. */
export async function listRecent(): Promise<number[]> {
	if (!isAvailable()) return [];

	const db = await initDB();
	const tx = db.transaction(STORE_NAME, 'readonly');
	const stored = await request<StoredRecent[]>(
		tx.objectStore(STORE_NAME).index('timestamp').getAll(undefined, MAX_RECENT)
	);
	db.close();
	return stored.toSorted((a, b) => b.timestamp - a.timestamp).map((entry) => entry.number);
}
