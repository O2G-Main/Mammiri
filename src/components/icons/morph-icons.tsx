import { type CSSProperties, type ReactNode, useId } from 'react'
import { Icon, Part } from '@/components/icons/icon'

// Bentuk garis dari Hugeicons free (MIT), dipecah per bagian supaya bisa bergerak sendiri.
// Gerakannya ada di styles/icons.css.
const HOUSE =
  'M3 11.9896V14.5C3 17.7998 3 19.4497 4.02513 20.4749C5.05025 21.5 6.70017 21.5 10 21.5H14C17.2998 21.5 18.9497 21.5 19.9749 20.4749C21 19.4497 21 17.7998 21 14.5V11.9896C21 10.3083 21 9.46773 20.6441 8.74005C20.2882 8.01237 19.6247 7.49628 18.2976 6.46411L16.2976 4.90855C14.2331 3.30285 13.2009 2.5 12 2.5C10.7991 2.5 9.76689 3.30285 7.70242 4.90855L5.70241 6.46411C4.37533 7.49628 3.71179 8.01237 3.3559 8.74005C3 9.46773 3 10.3083 3 11.9896Z'
const HUSK_FRONT =
  'M3.88481 20.1321C5.98804 22.2096 9.86304 21.7503 12.5399 19.1062C15.5988 16.0847 17.1823 15.1788 18.2931 14.5591C18.5175 14.434 18.5733 14.1229 18.3912 13.9429C14.7824 10.3783 8.75783 13.0463 8.10703 17.75'
const HUSK_LEFT =
  'M3.88481 20.1321C1.78158 18.0546 2.24717 14.2277 4.92401 11.5836C5.77111 10.956 7.39551 9.17678 7.65754 6.77425C7.68407 6.53098 7.99311 6.40789 8.16826 6.5809C9.47265 7.86934 10.1241 9.55848 10.1227 11.2472'
const COB =
  'M17.5917 13C19.9418 9.37568 22.5321 4.72423 21.0791 3.04556C19.3481 1.04574 14.0084 4.93844 10 8.33662'
const MAP =
  'M5.25345 4.19584L4.02558 4.90813C3.03739 5.48137 2.54329 5.768 2.27164 6.24483C2 6.72165 2 7.30233 2 8.46368V16.6283C2 18.1542 2 18.9172 2.34226 19.3418C2.57001 19.6244 2.88916 19.8143 3.242 19.8773C3.77226 19.9719 4.42148 19.5953 5.71987 18.8421C6.60156 18.3306 7.45011 17.7994 8.50487 17.9435C8.98466 18.009 9.44231 18.2366 10.3576 18.6917L14.1715 20.588C14.9964 20.9982 15.004 21 15.9214 21H18C19.8856 21 20.8284 21 21.4142 20.4013C22 19.8026 22 18.8389 22 16.9117V10.1715C22 8.24423 22 7.2806 21.4142 6.68188C20.8284 6.08316 19.8856 6.08316 18 6.08316H15.9214C15.004 6.08316 14.9964 6.08139 14.1715 5.6712L10.8399 4.01463C9.44884 3.32297 8.75332 2.97714 8.01238 3.00117C7.27143 3.02521 6.59877 3.41542 5.25345 4.19584Z'
const FRONT_BODY =
  'M18.4995 20.5C18.2663 17.5685 15.8417 15.2477 12.808 15.0521L11.9995 15C11.7107 15.0076 11.4416 15.0178 11.1877 15.0298C8.18075 15.1723 5.7304 17.5974 5.49951 20.5'

/** Garis tepi diam, isinya tumbuh dari tengah ke luar sampai penuh. */
export function HomeIcon() {
  const house = <path d={HOUSE} />
  return (
    <Icon>
      <Part
        grow={1.5}
        ink={
          <>
            {house}
            <path className="morph-seed" d={HOUSE} fill="white" />
          </>
        }
        cut={<path d="M9.25 17H14.75" />}
      >
        {house}
      </Part>
    </Icon>
  )
}

/** Kulit jagung membuka, tongkolnya muncul. */
export function KebunIcon() {
  const id = useId()
  const left = <path d={`${HUSK_LEFT}L8.10703 17.75Z`} />
  const front = <path d={`${HUSK_FRONT}ZL2.5 21.5`} />
  // Bagian di belakang kulit dipotong mengikuti kulit yang bergerak, celah 1 unit.
  const behind = (key: string, husks: ReactNode) => (
    <mask id={id + key} maskUnits="userSpaceOnUse" x="-2" y="-4" width="30" height="32">
      <rect x="-2" y="-4" width="30" height="32" fill="white" stroke="none" />
      <g className="morph-hide" fill="black" stroke="black" strokeWidth={3.5}>
        {husks}
      </g>
    </mask>
  )
  return (
    <Icon>
      {behind('front', <g className="corn-front">{front}</g>)}
      {behind(
        'both',
        <>
          <g className="corn-left">{left}</g>
          <g className="corn-front">{front}</g>
        </>,
      )}
      <g mask={`url(#${id}both)`}>
        <Part
          ink={<path d={COB} />}
          grow={19}
          move="corn-cob"
          cut={<path d="M14.4 8.3V8.31M17.7 5.9V5.91M17.4 9.4V9.41" />}
        >
          <path d={`${COB}L7.5 17.5L15 15.5Z`} />
        </Part>
      </g>
      <g mask={`url(#${id}front)`}>
        <Part ink={<path d={HUSK_LEFT} />} grow={9} move="corn-left">
          {left}
        </Part>
      </g>
      <Part ink={<path d={`${HUSK_FRONT}M3.88481 20.1321L2.5 21.5`} />} grow={9} move="corn-front">
        {front}
      </Part>
    </Icon>
  )
}

/** Seperti rumah: isi tumbuh dari tengah, lalu garis lipatan jadi celah. */
export function PetaIcon() {
  const map = <path d={MAP} />
  return (
    <Icon>
      <Part
        grow={1.5}
        ink={
          <>
            {map}
            <path d="M8 3V17.5M15 6.5V20.5" />
            <path className="morph-seed" d={MAP} fill="white" />
          </>
        }
        cut={<path d="M8 1V20M15 4V23" />}
      >
        {map}
      </Part>
    </Icon>
  )
}

/** Penanda kebun tetangga di peta dan context graph. */
export function TetanggaIcon() {
  const id = useId()
  const head = <circle cx="12" cy="9.25" r="3.25" />
  const body = <path d={`${FRONT_BODY}Z`} />
  return (
    <Icon>
      {/* Mask diam: tetangga lewat di belakang orang depan, dengan celah 1 unit. */}
      <mask id={id} maskUnits="userSpaceOnUse" x="-6" y="-2" width="36" height="28">
        <rect x="-6" y="-2" width="36" height="28" fill="white" stroke="none" />
        <g fill="black" stroke="black" strokeWidth={3.5}>
          {head}
          {body}
        </g>
      </mask>
      <g mask={`url(#${id})`}>
        <Part
          grow={9}
          ink={
            <path d="M5.50249 8.5C5.17908 7.99485 4.99158 7.39432 4.99158 6.75C4.99158 4.95507 6.44665 3.5 8.24157 3.5C8.68752 3.5 9.1125 3.58982 9.49939 3.75235M1.99927 17.9996C2.17923 15.7374 4.00049 13.5 6.00049 13" />
          }
        >
          <circle cx="8.24" cy="6.75" r="3.25" />
          <path d="M1.99927 17.9996C2.17923 15.7374 4.00049 13.5 6.00049 13H11V18Z" />
        </Part>
        <Part
          grow={9}
          ink={
            <path d="M18.4963 8.5C18.8197 7.99485 19.0072 7.39432 19.0072 6.75C19.0072 4.95507 17.5521 3.5 15.7572 3.5C15.3113 3.5 14.8863 3.58982 14.4994 3.75235M22.0007 17.9996C21.8208 15.7374 19.9995 13.5 17.9995 13" />
          }
        >
          <circle cx="15.76" cy="6.75" r="3.25" />
          <path d="M22.0007 17.9996C21.8208 15.7374 19.9995 13.5 17.9995 13H13V18Z" />
        </Part>
      </g>
      <Part
        grow={13}
        ink={
          <>
            {/* Tidak boleh lebih tebal dari diameter kepala, nanti tengahnya bolong. */}
            <g style={{ '--grow': '6.5px' } as CSSProperties}>{head}</g>
            <path d={FRONT_BODY} />
          </>
        }
      >
        {head}
        {body}
      </Part>
    </Icon>
  )
}

/** Garis tumbuh dari titik besar, lalu titik kecilnya muncul satu per satu. */
export function RelasiIcon() {
  const dots = [
    { cx: 20, cy: 5 },
    { cx: 16, cy: 16 },
    { cx: 5, cy: 20 },
  ]
  return (
    <Icon>
      <g fill="none">
        {['M11 5H18', 'M10 10L14.5 14.5', 'M5 11V18'].map((d, i) => (
          <path key={d} className="link-line" d={d} pathLength={1} style={{ animationDelay: `${i * 90}ms` }} />
        ))}
      </g>
      <Part ink={<circle cx="6.44" cy="6.44" r="4.44" />} grow={9.5}>
        <circle cx="6.44" cy="6.44" r="4.44" />
      </Part>
      {dots.map(({ cx, cy }, i) => (
        <g key={cx} className="link-dot" style={{ transformOrigin: `${cx}px ${cy}px`, animationDelay: `${i * 90 + 160}ms` }}>
          <Part ink={<circle cx={cx} cy={cy} r="2" />} grow={4.5}>
            <circle cx={cx} cy={cy} r="2" />
          </Part>
        </g>
      ))}
    </Icon>
  )
}

/** Jarum jam berputar mundur, seperti menengok riwayat. */
export function RiwayatIcon() {
  const face = <circle cx="12" cy="12" r="10" />
  const hands = (
    <>
      <path className="hand-minute" d="M12 8V12" />
      <path className="hand-hour" d="M12 12L14 14" />
    </>
  )
  return (
    <Icon>
      <Part
        grow={14}
        ink={
          <>
            {face}
            {hands}
          </>
        }
        cut={hands}
      >
        {face}
      </Part>
    </Icon>
  )
}
