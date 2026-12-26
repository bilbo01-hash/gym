// Beantwortet Anfragen nach Teilstücken einer Datei. Safari lädt Videos nur so.
// Klassisches Skript ohne Module, weil sw.js es mit importScripts lädt.
self.rangeResponse = async (range, response) => {
  const match = /^bytes=(\d*)-(\d*)$/.exec(range.trim());
  const [, from, to] = match ?? [];
  const readable = match && (from || to) && !(from && to && Number(from) > Number(to));
  if (!readable) return response; // unverständliche Angabe: ganze Datei liefern

  const data = await response.arrayBuffer();
  const size = data.byteLength;
  const start = from ? Number(from) : Math.max(0, size - Number(to)); // "-500" sind die letzten 500 Bytes
  const end = from && to ? Math.min(Number(to), size - 1) : size - 1;
  if (start >= size) {
    return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${size}` } });
  }
  return new Response(data.slice(start, end + 1), {
    status: 206,
    headers: {
      'Content-Type': response.headers.get('Content-Type') ?? 'application/octet-stream',
      'Content-Length': String(end - start + 1),
      'Content-Range': `bytes ${start}-${end}/${size}`,
      'Accept-Ranges': 'bytes',
    },
  });
};
