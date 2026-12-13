<script setup lang="ts">
// Seeded details keep the printed landscape still as the learner changes cards.
let seed = 73
const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
const homes = Array.from({ length: 38 }, (_, i) => ({
  x: i * 10 + 95,
  w: 6 + rand() * 13,
  h: 12 + rand() * 50,
}))
const flowers = Array.from({ length: 210 }, () => ({
  x: rand() * 170,
  y: rand() * 64,
  r: 1 + rand() * 4,
  c: ['#ffdeb6', '#ffe8cc', '#ef9977', '#ffbe93'][Math.floor(rand() * 4)],
}))
const trees = Array.from({ length: 42 }, () => ({ x: rand() * 460 + 40, r: 3 + rand() * 12 }))
</script>
<template>
  <svg class="seoul" viewBox="0 0 560 350" preserveAspectRatio="xMaxYMax meet" aria-hidden="true">
    <defs>
      <linearGradient id="sun" x2="0" y2="1">
        <stop stop-color="#ff9669" />
        <stop offset="1" stop-color="#ffc387" />
      </linearGradient>
      <linearGradient id="haze">
        <stop stop-color="#fff6e7" />
        <stop offset="1" stop-color="#fff6e7" stop-opacity="0" />
      </linearGradient>
      <pattern id="roof" width="9" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(12)">
        <rect width="9" height="12" fill="#254755" />
        <path d="M2 0v12" stroke="#53747c" stroke-width="2" />
      </pattern>
      <g id="pine">
        <path d="M2 55 Q-8 17 6 2 M-1 31 L-13 21 M0 23L15 12" fill="none" stroke="#365755" stroke-width="3" />
        <path d="M-21 22q0-10 9-8 7-9 18 7Zm19-8q-3-8 9-10 14-8 17 10ZM-9 7q4-14 17-9l8 9Z" fill="#397973" />
      </g>
      <g id="cloud" fill="#fff9ed">
        <path d="M0 0h101q-4-7-19-6-4-10-14-7Q51-34 34-10 15-14 11-4Z" />
        <rect x="24" y="5" width="55" height="2" rx="1" />
      </g>
    </defs>
    <circle cx="400" cy="125" r="71" fill="url(#sun)" />
    <use href="#cloud" transform="translate(423 126) scale(1.2)" />
    <use href="#cloud" transform="translate(180 153) scale(.69)" />
    <use href="#cloud" transform="translate(278 115) scale(.88)" />
    <path
      d="M176 95q6-1 11 5 1-7 10-9m8-15q6 0 9 5 3-5 8-6m-8 37q4-1 8 3 2-4 7-4"
      stroke="#754f46"
      stroke-width="2"
      fill="none"
      stroke-linecap="round"
    />
    <path
      d="M0 247 133 199 159 204 213 169 236 165 260 181 344 147 452 174 533 121 560 133V350H0"
      fill="#ffd4a6"
    />
    <path
      d="M0 260 73 220 152 224 259 183 284 186 325 173 409 203 486 149 535 176 560 152V350H0"
      fill="#efa47c"
    />
    <path d="M65 257Q143 222 231 211T349 159Q360 149 375 154L481 194 561 172V350H90" fill="#90ada0" />
    <g transform="translate(363 0)">
      <path d="M-5 155-2 80H2L5 155Z" fill="#496575" />
      <path d="M-5 155-2 80H0V155Z" fill="#fff1d9" />
      <path d="M0 80V31" stroke="#704741" stroke-width="2" />
      <path d="M0 74V49" stroke="#e36f4e" stroke-width="4" />
      <path d="M0 52V42M0 62V56" stroke="#fff5e3" stroke-width="3" />
      <path d="M-11 76H11L8 90 4 93H-4L-8 90Z" fill="#455c6e" />
      <path d="M-11 76H11M-9 85H9M-7 90H7" stroke="#fff3d8" stroke-width="2.5" />
      <path d="M-13 74H13M-6 69H6" stroke="#c66345" stroke-width="3" />
    </g>
    <path d="M0 276Q140 201 237 231T420 193L560 165V350H0" fill="#75968d" />
    <g v-for="(h, i) in homes" :key="i" :transform="'translate(' + h.x + ' ' + (267 - h.h) + ')'">
      <rect :width="h.w" :height="h.h" :fill="['#f6d6ad', '#f5b994', '#e59972', '#fff1cf'][i % 4]" />
      <rect x="1" :width="h.w * 0.24" :height="h.h" fill="#a36e61" opacity=".28" />
      <path
        :d="'M' + (h.w - 4) + ' 4v' + (h.h - 6)"
        stroke="#98665b"
        stroke-width="3"
        stroke-dasharray="3 4"
        opacity=".55"
      />
    </g>
    <path d="M0 253H560V350H0" fill="#88c7c1" />
    <path
      d="M180 262h92m-38 10h54m-74 9h101m-155 6h58m98-20h35m-90 29h78"
      stroke="#ffedc6"
      stroke-width="2"
      stroke-linecap="round"
    />
    <path d="M0 292Q125 267 228 312L560 239V350H0" fill="#4e887d" />
    <circle
      v-for="(t, i) in trees"
      :key="'t' + i"
      :cx="t.x"
      :cy="325 - t.x * 0.115"
      :r="t.r"
      :fill="['#609686', '#396e66', '#f8ac75'][i % 3]"
    />
    <use href="#pine" transform="translate(286 256) scale(.9)" />
    <use href="#pine" transform="translate(309 244) scale(1.2)" />
    <g transform="translate(317 189)">
      <path d="M45 53h207v120H45Z" fill="#ffe0ac" />
      <path d="M42 74h208v13H42Z" fill="#ad4e38" />
      <path d="M52 70v98m44-98v98m52-98v98m44-98v98m44-98v98" stroke="#ba5d3c" stroke-width="9" />
      <g v-for="i in 4" :key="i" :transform="'translate(' + (i * 47 + 12) + ' 94)'">
        <rect width="31" height="44" fill="#607c74" stroke="#a45239" stroke-width="4" />
        <path d="M6 0v44m9-44v44m9-44v44M0 9h31M0 20h31M0 31h31" stroke="#ffe9bb" stroke-width="2" />
      </g>
      <path d="M26 60Q126 64 165 5L300 8V67Q92 106 26 60Z" fill="#934f39" />
      <path d="M22 57Q128 65 163 3Q244 18 300 -5V61Q113 98 22 57" fill="url(#roof)" />
      <path
        d="M22 57Q128 65 163 3Q244 18 300 -5M22 57Q105 96 302 60"
        stroke="#213e48"
        stroke-linecap="round"
        stroke-width="7"
        fill="none"
      />
      <path d="M22 53Q128 62 163 0Q244 15 300 -9" stroke="#fff0ce" stroke-width="3" fill="none" />
      <path d="M41 64Q118 89 290 60" stroke="#ffcf8c" stroke-width="3" stroke-dasharray="2 6" fill="none" />
    </g>
    <path d="M0 350Q110 300 232 328T408 313Q498 280 565 319V351" fill="#245358" />
    <g transform="translate(443 12) rotate(14)">
      <path
        d="M160 38Q100 39 16 66M142 43Q109 67 73 77M102 44 63 30"
        stroke="#734638"
        stroke-width="5"
        fill="none"
      />
      <circle v-for="(f, i) in flowers" :key="i" :cx="f.x" :cy="f.y + 36 - f.x * 0.3" :r="f.r" :fill="f.c" />
    </g>
    <g transform="translate(195 303) rotate(9)">
      <circle
        v-for="(f, i) in flowers"
        :key="i"
        :cx="f.x"
        :cy="f.y + 15 * Math.sin(f.x / 18)"
        :r="f.r * 1.3"
        :fill="f.c"
      />
    </g>
    <g transform="translate(253 164) rotate(-7)">
      <path
        d="M0 26Q0 1 36 1T72 26Q72 48 44 50L29 62 30 50Q0 49 0 26"
        fill="#fffdf5"
        stroke="#f3bc8e"
        stroke-width="2"
      />
      <path d="M21 26h.1m14 0h.1m14 0h.1" stroke="#297a73" stroke-width="7" stroke-linecap="round" />
    </g>
    <g transform="translate(318 212) rotate(8)">
      <path d="M0 19Q0 0 26 0T52 19Q52 33 39 36L43 47 28 38Q0 39 0 19" fill="#157569" />
      <path d="M26 30C-1 11 21 5 26 15 32 5 53 11 26 30" fill="#fff3d8" />
    </g>
    <rect x="-3" y="-1" width="283" height="352" fill="url(#haze)" />
  </svg>
</template>
