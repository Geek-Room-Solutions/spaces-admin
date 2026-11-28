import type { SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement>;

export function GoogleIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" {...props}>
      <path
        fill="#EA4335"
        d="M12 10.2v3.9h5.5c-.24 1.26-.96 2.33-2.04 3.05l3.3 2.56c1.92-1.77 3.03-4.38 3.03-7.48 0-.72-.06-1.41-.18-2.07H12Z"
      />
      <path
        fill="#34A853"
        d="M5.27 14.29 4.53 14.86l-2.64 2.05A10 10 0 0 0 12 22c2.7 0 4.96-.89 6.61-2.42l-3.3-2.56c-.9.6-2.06.97-3.31.97-2.6 0-4.81-1.76-5.6-4.12l-1.13.42Z"
      />
      <path
        fill="#4A90E2"
        d="M1.89 7.09A9.9 9.9 0 0 0 2 16.91l3.27-2.62A6 6 0 0 1 5 12c0-.8.14-1.58.39-2.3L1.89 7.09Z"
      />
      <path
        fill="#FBBC05"
        d="M12 5.98c1.47 0 2.78.5 3.82 1.5l2.86-2.86C16.95 3 14.7 2 12 2a10 10 0 0 0-10.11 5.09L5.39 9.7C6.18 7.34 8.4 5.98 12 5.98Z"
      />
    </svg>
  );
}
