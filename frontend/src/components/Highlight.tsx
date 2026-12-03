
export default function Highlight({ html }: { html: string }) {
  const parts = html.split(/(<b>.*?<\/b>)/gs);
  return (
    <>
      {parts.map((part, i) =>
        part.startsWith("<b>") && part.endsWith("</b>") ? (
          <mark key={i} className="bg-amber-200 text-[#3d342a] rounded px-0.5">
            {part.slice(3, -4)}
          </mark>
        ) : (
          <span key={i}>{part}</span>
        )
      )}
    </>
  );
}