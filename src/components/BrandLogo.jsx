import { useThemeStore } from '../store/useThemeStore';

export default function BrandLogo({
  className = 'h-8 w-auto',
  alt = 'Rovexn',
  forceVariant, // optional: 'light' | 'dark' (useful over fixed dark hero banners)
}) {
  const theme = useThemeStore((s) => s.theme);
  const activeTheme = forceVariant || theme;
  const src = activeTheme === 'dark' ? '/Rovexn_dg.png' : '/Rovexn_lg.png';

  return (
    <img
      src={src}
      alt={alt}
      className={`${className} object-contain select-none`}
      decoding="async"
    />
  );
}
