import IconFaceFrownFill from '../icon/icon-face-frown-fill.js';
import IconFaceMehFill from '../icon/icon-face-meh-fill.js';
import IconFaceSmileFill from '../icon/icon-face-smile-fill.js';
import IconStarFill from '../icon/icon-star-fill.js';
const icons = {
  'star-fill': IconStarFill,
  'face-frown-fill': IconFaceFrownFill,
  'face-meh-fill': IconFaceMehFill,
  'face-smile-fill': IconFaceSmileFill,
};
export function RateIcon({ name }: { name: keyof typeof icons }) {
  const Glyph = icons[name];
  return <Glyph focusable="false" />;
}
