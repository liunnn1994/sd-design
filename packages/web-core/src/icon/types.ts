export interface IconBaseProps {
  size?: number | string | undefined;
  rotate?: number | undefined;
  spin?: boolean | undefined;
}

export interface IconStrokeProps extends IconBaseProps {
  strokeWidth?: number;
  strokeLinecap?: 'butt' | 'round' | 'square';
  strokeLinejoin?: 'arcs' | 'bevel' | 'miter' | 'miter-clip' | 'round';
}
