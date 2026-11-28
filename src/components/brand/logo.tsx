import Link from "next/link";

import { siteUrl } from "@/lib/site";
import { cn } from "@/lib/utils";

const SLASH_PATH =
  "M276 64 L279 73 L277 81 L275 89 L272 97 L270 105 L268 113 L266 121 L264 129 L262 137 L259 145 L257 153 L255 161 L253 169 L251 177 L248 185 L246 193 L244 201 L242 209 L240 217 L237 225 L235 233 L233 241 L230 249 L228 257 L226 265 L224 273 L222 281 L219 289 L217 297 L215 305 L212 313 L210 321 L209 323 L206 324 L204 322 L202 319 L200 315 L198 311 L197 308 L196 306 L195 302 L194 299 L195 295 L196 291 L197 285 L198 283 L199 276 L200 267 L202 263 L204 259 L205 248 L207 244 L208 243 L209 233 L210 231 L212 227 L214 221 L215 213 L217 208 L218 207 L219 203 L220 199 L222 191 L224 187 L225 176 L227 170 L229 168 L230 165 L231 155 L233 151 L234 150 L235 141 L236 139 L238 134 L240 131 L241 119 L242 117 L244 115 L245 112 L246 103 L248 99 L250 95 L251 92 L253 86 L254 85 L255 80 L257 76 L260 75 L262 72 L264 71 L266 70 L269 68 L272 67 L273 66 Z";

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="32 54 408 280"
      className={cn("h-6 w-auto overflow-visible", className)}
      aria-hidden="true"
      fill="none"
    >
      <g stroke="#04aeb7" strokeWidth="20" strokeLinecap="round" strokeLinejoin="round">
        <path d="M169 74 L52 192 L170 310 L170 255" />
        <path d="M303 74 L420 176 L303 277 L340 311" />
      </g>
      <path d={SLASH_PATH} fill="#ef5a1f" />
      <circle cx="158.5" cy="185" r="27.5" className="fill-paper" />
      <circle cx="310.5" cy="185" r="27.5" className="fill-paper" />
    </svg>
  );
}

export function Logo({ className }: { className?: string }) {
  return (
    <Link
      href={siteUrl("/")}
      aria-label="Geek Space home"
      className={cn("flex items-center gap-2.5", className)}
    >
      <LogoMark />
      <span className="text-paper text-[15px] font-semibold tracking-[-0.02em]">Geek Space</span>
    </Link>
  );
}
