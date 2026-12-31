import type { CSSProperties } from "react";
import { DistanceRulers } from "@/components/distance-rulers";
import { PlotMark, PlotShapes } from "@/components/plot-shapes";
import type { Pair } from "@/lib/fields";
import { center, type Point, TILE, tileUrl, ZOOM } from "@/lib/geo";

const RATIO = 8 / 5;

/** Citra diteruskan ke bawah wadah sejauh ini (kali tinggi wadah), untuk alas teks di kartu. */
const BLEED = 0.75;

/**
 * Citra satelit dengan batas petak sendiri dan semua tetangganya. Jarak yang belum memenuhi syarat digambar sebagai penggaris. Wadahnya harus berasio 8:5.
 * Petak selalu muat di dalam wadah, sedangkan citranya menembus ke bawah dan dipotong oleh kartu.
 * Garis petak ada di z-2, jadi overlay di z-1 menggelapkan citra tanpa menutupi petak hay galer.
 */
export function FieldMap({ pairs }: { pairs: Pair[] }) {
  const { own } = pairs[0].place;
  const neighbors = pairs.map((pair) => pair.place.neighbor);
  const all = [own, ...neighbors].flat();
  const xs = all.map((p) => p.x);
  const ys = all.map((p) => p.y);
  const [left, right, top, bottom] = [
    Math.min(...xs),
    Math.max(...xs),
    Math.min(...ys),
    Math.max(...ys),
  ];
  // Ruang di sekeliling petak, lalu dilebarkan ke rasio wadah.
  const width = Math.max((right - left) * 1.3, (bottom - top) * 1.35 * RATIO);
  const height = width / RATIO;
  const x0 = (left + right - width) / 2;
  // Petak diturunkan sedikit dari tengah, tapi selalu menyisakan 7% di bawahnya.
  const spare = (height - (bottom - top)) / 2;
  const y0 =
    (top + bottom - height) / 2 - Math.min(height * 0.1, spare - height * 0.07);

  // Batas area fokus dalam persen lapisan .map-focus, yang setinggi citra.
  const full = height * (1 + BLEED);
  const focus = {
    "--left": `${((left - x0) / width) * 100 - 2}%`,
    "--right": `${((right - x0) / width) * 100 + 2}%`,
    "--top": `${((top - y0) / full) * 100 - 2}%`,
    "--bottom": `${((bottom - y0) / full) * 100 + 1}%`,
    height: `${(1 + BLEED) * 100}%`,
  } as CSSProperties;

  // Tetangga yang jauh memakai citra yang lebih kasar, jadi potongannya tetap sedikit.
  const level = ZOOM - Math.max(0, Math.ceil(Math.log2(width / 1500)));
  const tile = TILE * 2 ** (ZOOM - level);
  const tiles = [];
  for (
    let ty = Math.floor(y0 / tile);
    ty * tile < y0 + height * (1 + BLEED);
    ty++
  )
    for (let tx = Math.floor(x0 / tile); tx * tile < x0 + width; tx++)
      tiles.push([tx, ty]);

  // Koordinat dikurangi x0/y0: angka piksel dunia terlalu besar untuk presisi SVG.
  const local = (p: Point) => ({ x: p.x - x0, y: p.y - y0 });
  const at = (p: Point) => ({
    left: `${(p.x / width) * 100}%`,
    top: `${(p.y / height) * 100}%`,
  });
  return (
    <div className="relative aspect-[8/5]" aria-hidden>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="absolute inset-0 size-full overflow-visible"
      >
        {tiles.map(([tx, ty]) => (
          // Lebih 1 piksel supaya sambungan antar potongan citra tidak kelihatan.
          <image
            key={`${tx}/${ty}`}
            href={tileUrl(level, tx, ty)}
            x={tx * tile - x0}
            y={ty * tile - y0}
            width={tile + 1}
            height={tile + 1}
            // Tanpa sinyal, tampilkan warna dasar dan batas petak saja, bukan ikon gambar rusak.
            onError={(e) => (e.currentTarget.style.visibility = "hidden")}
          />
        ))}
      </svg>
      <div className="map-focus" style={focus} />
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="absolute inset-0 z-2 size-full"
      >
        <PlotShapes own={own.map(local)} neighbors={neighbors.map((ring) => ring.map(local))} />
      </svg>
      <PlotMark style={at(local(center(own)))} />
      {neighbors.map((ring, i) => (
        <PlotMark key={i} neighbor style={at(local(center(ring)))} />
      ))}
      <DistanceRulers
        places={pairs.map((pair) => pair.place)}
        at={(p) => at(local(p))}
        size={(length) => `${(length / width) * 100}%`}
      />
    </div>
  );
}
