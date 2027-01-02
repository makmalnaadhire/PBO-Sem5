/**
 * Ilustrasi hero direktori: gedung dengan ramp dan pintu lebar.
 * Skala 0,7px per cm, sehingga ramp (252 x 21) benar-benar 1:12 dan
 * pintu (63) setara 90 cm, sesuai indikator audit EduTrax.
 * Sisi kiri menempel pada tepi kolom isi; gedung di kanan dijaga tetap utuh,
 * jadi tidak ikut bergeser ke tepi kolom.
 */

const GROUND = 300;
const FLOOR = 279;
const RAMP_START = 10;
const RAMP_END = 262;
const RAIL_POSTS = [26, 72, 118, 164, 210, 256];

const rampY = (x: number) => GROUND - (x - RAMP_START) / 12;

function MeasureTape({ x, y, width }: { x: number; y: number; width: number }) {
  const ticks = Math.floor(width / 7);
  return (
    <g className="hero-scene-measure">
      <rect
        x={x}
        y={y}
        width={width}
        height={9}
        rx={1.5}
        className="hero-scene-tape"
      />
      {Array.from({ length: ticks - 1 }, (_, index) => (
        <path
          key={index}
          d={`M${x + (index + 1) * 7} ${y}v${(index + 1) % 5 === 0 ? 7 : 4}`}
          className="hero-scene-tick"
        />
      ))}
    </g>
  );
}

function Tree({ x, scale = 1 }: { x: number; scale?: number }) {
  return (
    <g transform={`translate(${x} ${GROUND}) scale(${scale})`}>
      <g className="hero-scene-tree">
        <path
          d="M0 0V-112M0 -62L20 -86M0 -48L-18 -70"
          className="hero-scene-trunk"
        />
        <circle cx={-20} cy={-96} r={28} className="hero-scene-leaf" />
        <circle cx={22} cy={-104} r={30} className="hero-scene-leaf" />
        <circle cx={0} cy={-134} r={34} className="hero-scene-leaf" />
      </g>
    </g>
  );
}

function Block({
  x,
  width,
  height,
  columns,
  rows,
}: {
  x: number;
  width: number;
  height: number;
  columns: number;
  rows: number;
}) {
  const cellWidth = (width - 24) / columns;
  const cellHeight = (height - 40) / rows;
  return (
    <g>
      <rect
        x={x}
        y={GROUND - height}
        width={width}
        height={height}
        className="hero-scene-far"
      />
      {Array.from({ length: columns * rows }, (_, index) => (
        <rect
          key={index}
          x={x + 12 + (index % columns) * cellWidth + 7}
          y={GROUND - height + 18 + Math.floor(index / columns) * cellHeight}
          width={cellWidth - 14}
          height={cellHeight - 18}
          className="hero-scene-glass"
        />
      ))}
    </g>
  );
}

export function HeroScene() {
  return (
    <div className="hero-scene">
      <div className="hero-scene-ground" />

      <svg
        aria-hidden="true"
        className="hero-scene-left"
        width={900}
        height={340}
        viewBox="0 0 900 340"
      >
        <Block x={20} width={210} height={190} columns={4} rows={3} />
        <Tree x={290} scale={0.85} />
        <Block x={350} width={250} height={150} columns={4} rows={2} />
        <Tree x={660} scale={0.75} />
        <Block x={705} width={115} height={118} columns={2} rows={2} />
        <Tree x={832} />
      </svg>

      <svg
        role="img"
        aria-label="Ilustrasi pengguna kursi roda menaiki ramp dengan kelandaian 1 banding 12 menuju pintu gedung selebar 90 sentimeter."
        className="hero-scene-right"
        width={1240}
        height={340}
        viewBox="0 0 1240 340"
      >
        <Block x={905} width={290} height={200} columns={5} rows={3} />
        <Tree x={835} />

        {/* Gedung utama */}
        <rect
          x={285}
          y={56}
          width={460}
          height={FLOOR - 56}
          className="hero-scene-wall"
        />
        <rect
          x={266}
          y={44}
          width={498}
          height={14}
          rx={2}
          className="hero-scene-roof"
        />
        <rect
          x={RAMP_END}
          y={FLOOR}
          width={502}
          height={GROUND - FLOOR}
          className="hero-scene-roof"
        />
        {[415, 487, 559, 631].map((x) => (
          <rect
            key={x}
            x={x}
            y={132}
            width={60}
            height={96}
            className="hero-scene-glass"
          />
        ))}

        {/* Pintu masuk selebar 90 cm */}
        <rect
          x={318}
          y={132}
          width={63}
          height={FLOOR - 132}
          className="hero-scene-door"
        />
        <path d="M371 196v28" className="hero-scene-handle" />
        <path d="M318 118v14M381 118v14" className="hero-scene-guide" />
        <MeasureTape x={318} y={110} width={63} />
        <text
          x={349.5}
          y={101}
          textAnchor="middle"
          className="hero-scene-label"
        >
          90 cm
        </text>

        {/* Pengguna tongkat putih */}
        <g transform={`translate(440 ${FLOOR})`} className="hero-scene-person">
          <path
            d="M-5 -4L-1 -52M7 -4L2 -52"
            strokeWidth={9}
            className="hero-scene-limb"
          />
          <path d="M0 -58V-86" strokeWidth={18} className="hero-scene-torso" />
          <circle cx={-1} cy={-107} r={9.5} className="hero-scene-head" />
          <path
            d="M-3 -86L-12 -66L-21 -60"
            strokeWidth={6}
            className="hero-scene-head-line"
          />
          <path
            d="M-21 -60L-43 -1"
            strokeWidth={2.5}
            className="hero-scene-torso hero-scene-cane"
          />
        </g>

        {/* Ramp 1:12 */}
        <path
          d={`M${RAMP_START} ${GROUND}L${RAMP_END} ${FLOOR}V${GROUND}Z`}
          className="hero-scene-roof"
        />

        {/* Pengguna kursi roda */}
        <g
          transform={`translate(134 ${rampY(134)}) rotate(-4.76)`}
          className="hero-scene-person"
        >
          <g className="hero-scene-rider">
            <path
              d="M3 -38H26L33 -12H41"
              strokeWidth={8}
              className="hero-scene-limb"
            />
            <path
              d="M0 -42L2 -66"
              strokeWidth={17}
              className="hero-scene-torso"
            />
            <circle cx={6} cy={-87} r={9.5} className="hero-scene-head" />
            <path
              d="M-21 -64H-13L-9 -30H24L31 -7"
              strokeWidth={3}
              className="hero-scene-chair"
            />
            <circle
              cx={0}
              cy={-21}
              r={19.5}
              strokeWidth={3}
              className="hero-scene-chair"
            />
            <path
              d="M0 -40V-2M-19 -21H19M-13.4 -34.4L13.4 -7.6M-13.4 -7.6L13.4 -34.4"
              strokeWidth={1}
              className="hero-scene-chair hero-scene-spokes"
            />
            <circle
              cx={30}
              cy={-6}
              r={4.5}
              strokeWidth={3}
              className="hero-scene-chair"
            />
            <path
              d="M3 -66L15 -50L9 -39"
              strokeWidth={6}
              className="hero-scene-head-line"
            />
          </g>
        </g>

        {/* Pegangan setinggi 65 dan 80 cm */}
        {RAIL_POSTS.map((x) => (
          <path
            key={x}
            d={`M${x} ${rampY(x)}v-56`}
            className="hero-scene-rail"
          />
        ))}
        {[45.5, 56].map((height) => (
          <path
            key={height}
            d={`M18 ${rampY(18) - height}L${RAMP_END} ${FLOOR - height}H285`}
            className="hero-scene-rail"
          />
        ))}

        <MeasureTape x={RAMP_START} y={313} width={252} />
        <text x={274} y={322} className="hero-scene-label">
          Ramp 1:12
        </text>
      </svg>
    </div>
  );
}
