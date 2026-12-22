// Shows the emojis in a text as iOS pictures, the same on every phone.
// Pictures are from the emoji-datasource-apple package; an emoji without a
// picture in assets/emoji stays as plain text.
const files = import.meta.glob('../assets/emoji/*.png', { eager: true, query: '?url', import: 'default' })
const pictures = Object.fromEntries(Object.entries(files).map(([path, url]) => [path.match(/([0-9a-f]+)\.png$/)[1], url]))

export default function Emoji({ children }) {
  return String(children ?? '').split(/(\p{Extended_Pictographic}\uFE0F?)/u).map((part, index) => {
    const url = index % 2 ? pictures[part.codePointAt(0).toString(16)] : null
    return url ? <img key={index} className="emoji" src={url} alt={part} draggable="false" /> : part
  })
}
