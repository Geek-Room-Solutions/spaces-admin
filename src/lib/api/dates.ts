/** The API sends RFC 3339 strings; the UI was written against Date objects. */
export const toDate = (value: string) => new Date(value);

export const toDateOrNull = (value: string | null | undefined) => (value ? new Date(value) : null);
