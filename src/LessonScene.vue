<script setup lang="ts">
import Seoul from './Seoul.vue'
defineProps<{ lesson: number }>()
const titles = [
  '问候 · 首尔初见',
  '学校与家 · 校园钟楼',
  '家人与朋友 · 合影',
  '饮食 · 韩式拌饭',
  '日常生活 · 早餐时光',
  '购物 · 街角小店',
  '交通 · 城市巴士',
  '电话 · 来电',
  '天气与季节 · 雨后彩虹',
  '节假日与假期 · 济州旅行',
]
</script>
<template>
  <Seoul v-if="lesson === 1" data-scene="1" />
  <svg
    v-else
    class="seoul"
    :data-scene="lesson"
    viewBox="0 0 560 350"
    preserveAspectRatio="xMaxYMax meet"
    aria-hidden="true"
    stroke-linecap="round"
    stroke-linejoin="round"
  >
    <title>{{ titles[lesson - 1] }}</title>
    <defs>
      <linearGradient id="fade">
        <stop offset="0" stop-color="white" stop-opacity="0" />
        <stop offset=".21" stop-color="white" stop-opacity="0" />
        <stop offset=".44" stop-color="white" stop-opacity=".9" />
        <stop offset=".54" stop-color="white" />
      </linearGradient>
      <mask id="edge"><rect x="0" y="0" width="560" height="350" fill="url(#fade)" /></mask>
      <linearGradient
        v-for="[id, a, b] in [
          ['sea', '7ccbc3', '228983'],
          ['shell', 'fffdf0', 'f1d8ac'],
          ['warm', 'ff9263', 'd64e3b'],
          ['jade', '399a88', '0a5557'],
          ['gold', 'ffd679', 'f09338'],
          ['ink', '395964', '163942'],
        ]"
        :key="id"
        :id="id"
        x2=".22"
        y2="1"
      >
        <stop :stop-color="'#' + a" />
        <stop offset="1" :stop-color="'#' + b" />
      </linearGradient>
      <pattern id="gingham" width="38" height="38" patternUnits="userSpaceOnUse">
        <rect width="38" height="38" fill="#ffebcd" />
        <path d="M0 9H38M9 0V38" stroke="#f29a70" opacity=".33" stroke-width="18" />
      </pattern>
      <pattern id="grid" width="24" height="19" patternUnits="userSpaceOnUse">
        <path d="M2 16V5Q7-1 12 5V16Z" fill="#365966" />
        <path d="M8 3v13" stroke="#fbdeb3" stroke-width="2" />
      </pattern>
      <g id="cloudy" fill="#fffaf0">
        <path d="M-59 4q5-14 24-12Q-31-26-14-23Q7-51 30-20Q46-21 49-8Q66-8 70 4Z" />
        <rect x="-29" y="10" rx="2" width="63" height="4" />
      </g>
      <g id="birds" stroke="#995a4b" stroke-width="2.5" fill="none">
        <path d="M0 0q6-2 12 5 3-6 11-8M31-14q7 0 10 5 1-5 8-6M42 9q5-1 8 3 1-3 6-4" />
      </g>
      <g id="spark" fill="#fffef1"><path d="M0-16Q1-1 11 0Q1 1 0 16Q-1 1-11 0Q-1-1 0-16" /></g>
      <g id="leafy" fill="url(#jade)">
        <path
          d="M0 30Q-6-23 12-63Q35-32 0 30M0 33Q12-27 47-31Q49 2 0 33M0 34Q-45 26-54-9Q-15-11 0 34M2 27Q-41-25-22-49Q-3-39 2 27M0 36Q25 0 53 9Q35 39 0 36"
        />
        <path d="M-35 3-1 32 9-40M-18-22 0 32 34-19" stroke="#83bca0" stroke-width="2" fill="none" />
      </g>
      <g id="tree">
        <path d="M0 9C-74 8-29-108 2-103S74 7 0 9" fill="currentColor" />
        <path d="M0-74V38M-18-40 0-18 17-52" fill="none" stroke="#4d5951" stroke-width="5" />
        <path
          d="M-14-67l-4 8m35 21 2-5m-39 26-2-5M10-82l1 4"
          stroke="#fff0bb"
          opacity=".6"
          stroke-width="4"
        />
      </g>
      <g id="clockface">
        <circle r="75" fill="url(#shell)" />
        <circle r="68" fill="#fff8e7" stroke="#f4cca1" stroke-width="2" />
        <path
          v-for="i in 12"
          :key="i"
          d="M0-62V-53"
          :transform="'rotate(' + i * 30 + ')'"
          stroke="#29555b"
          stroke-width="4"
        />
        <path d="M-27 15 0 0V-44" stroke="#23434c" stroke-width="7" fill="none" />
        <path d="M0 0 26 29" stroke="#e36447" stroke-width="3" />
        <circle r="7" fill="#df593b" />
      </g>
      <g id="book">
        <path d="M95 0H10Q-4 0-4 11T10 22H95" fill="currentColor" />
        <path d="M95 4H11Q0 11 11 18H95Q89 10 95 4" fill="#fff2c8" />
        <path d="M30 10H91M15 14H58" stroke="#e8bc82" stroke-width="1.5" />
      </g>
      <g id="portrait">
        <path d="M-46 53Q-44 4-1 6Q43 4 46 53" fill="currentColor" />
        <path d="M-18 12Q-8 40 0 20Q10 39 19 12" fill="#fff4cf" />
        <rect x="-9" y="-6" width="18" height="26" rx="8" fill="#e89c70" />
        <ellipse cx="0" cy="-15" rx="34" ry="28" fill="#f1aa7d" />
        <rect x="-28" y="-51" width="56" height="60" rx="27" fill="#ffcd9f" />
        <g fill="#313f43">
          <ellipse cx="-11" cy="-15" rx="2.5" ry="3.5" />
          <ellipse cx="11" cy="-15" rx="2.5" ry="3.5" />
        </g>
        <path d="M-5-6Q0-1 5-6" fill="none" stroke="#ab5443" stroke-width="2.5" />
        <path d="M-21-8h4m34 0h4" stroke="#f69a7d" stroke-width="5" />
      </g>
      <g id="flower">
        <ellipse
          v-for="i in 6"
          :key="i"
          :transform="'rotate(' + i * 60 + ')'"
          cy="-7"
          rx="4"
          ry="6"
          fill="currentColor"
        />
        <circle r="4.5" fill="#ffa626" />
      </g>
      <g id="backdrop">
        <path d="M46 268 213 180 254 198 335 140 414 179 513 98 562 122V353H10" fill="#f5c093" />
        <path d="M40 278Q224 210 280 206T454 178L567 152V354H54" fill="#a5c3a9" />
        <path d="M36 297Q110 217 270 252T565 201V351H66" fill="#649b87" />
      </g>
    </defs>
    <g mask="url(#edge)">
      <!-- School and home: an ivy-covered stone campus, a house and textbooks. -->
      <g v-if="lesson === 2">
        <circle cx="374" cy="118" r="76" fill="#ffd076" />
        <use href="#cloudy" transform="translate(514 104) scale(.8)" />
        <use href="#birds" transform="translate(226 98)" />
        <use href="#backdrop" />
        <path d="M103 299Q274 262 561 254V351H110" fill="#92b985" />
        <g transform="translate(299 119)">
          <path d="M0 62H252V154H0Z" fill="#edba83" />
          <path d="M-12 66 16 30H228L264 66Z" fill="url(#ink)" />
          <path d="M0 73H252M0 111H252M0 151H252" stroke="#ffe1ae" stroke-width="7" />
          <rect x="3" y="76" width="238" height="70" fill="url(#grid)" />
          <path d="M82 151V-5H154V151Z" fill="#ffd59a" />
          <path d="M78 2 115-54 158 2Z" fill="#225260" />
          <path d="M115-50V-76L139-69 115-61" fill="#e36745" stroke="#a85b40" stroke-width="2" />
          <path d="M78 3H158M78 62H158" stroke="#fbefcd" stroke-width="8" />
          <use href="#clockface" transform="translate(118 33) scale(.29)" />
          <path
            d="M98 151V111Q99 93 118 86Q137 93 138 111V151"
            fill="#224952"
            stroke="#fff1c8"
            stroke-width="6"
          />
          <path d="M118 94V150" stroke="#815238" stroke-width="4" />
          <path d="M73 151H163M64 161H172" stroke="#ffe6bf" stroke-width="10" />
        </g>
        <path d="M421 283 360 351H536L455 283" fill="#fbe4bb" />
        <use href="#tree" transform="translate(323 245) scale(.83)" color="#418572" />
        <use href="#tree" transform="translate(524 250)" color="#e68047" />
        <path d="M209 281V231L255 192 306 231V281" fill="#fff1c9" />
        <path d="M197 234 255 186 314 234" stroke="#be5d40" stroke-width="11" fill="none" />
        <path d="M244 281V241H265V281" fill="#36625a" />
        <use href="#tree" transform="translate(209 260) scale(.63)" color="#6d9a62" />
        <path d="M120 351Q235 286 308 313T560 302V351" fill="#397969" />
        <g transform="translate(260 316) scale(1.45)">
          <use href="#book" color="#173f4a" />
          <use href="#book" x="9" y="-22" color="#e76043" />
          <use href="#book" color="#f8ad4e" transform="translate(-2 -36) rotate(-5)" />
        </g>
        <use href="#leafy" transform="translate(506 332) rotate(-18)" />
        <use
          v-for="i in 6"
          :key="i"
          href="#flower"
          :transform="'translate(' + (450 + i * 17) + ' ' + (330 + 9 * Math.sin(i * 4)) + ') scale(.6)'"
          color="#fff2ca"
        />
      </g>

      <!-- Family portrait and a small film camera. -->
      <g v-else-if="lesson === 3">
        <path d="M156 350Q195 201 310 128T560 64V350" fill="#ffcfad" />
        <path d="M110 295H560V350H110" fill="#ebad78" />
        <use href="#leafy" transform="translate(529 191) scale(1.4) rotate(-16)" />
        <g transform="translate(292 62) rotate(7 106 123)">
          <rect x="-2" y="6" width="224" height="244" rx="9" fill="#a15d41" />
          <rect width="222" height="242" rx="9" fill="#e8945f" stroke="#c57a49" stroke-width="4" />
          <rect x="12" y="12" width="198" height="218" rx="3" fill="#fff8e6" />
          <rect x="24" y="23" width="174" height="179" fill="#a7d9ce" />
          <circle cx="76" cy="62" r="25" fill="#ffebaf" />
          <use href="#cloudy" transform="translate(157 60) scale(.5)" />
          <path d="M24 132Q74 89 120 103T198 87V201H24Z" fill="#6da991" />
          <g transform="translate(75 123)">
            <circle cy="-28" r="33" fill="#3b3835" />
            <use href="#portrait" color="#215b6b" />
            <path d="M-31-24Q-40-55-10-60Q30-69 32-22L19-37Q-5-28-13-40L-28-22" fill="#393a34" />
            <g stroke="#3d4946" fill="none" stroke-width="2">
              <circle cx="-12" cy="-14" r="9" />
              <circle cx="12" cy="-14" r="9" />
              <path d="M-3-15h6" />
            </g>
          </g>
          <g transform="translate(151 126)">
            <rect x="-35" y="-59" width="70" height="83" rx="32" fill="#543c33" />
            <use href="#portrait" color="#d55b43" />
            <path d="M-32-14C-50-64 33-81 32-21Q10-24 0-42Q-14-21-32-14" fill="#543c33" />
            <use href="#flower" transform="translate(26 -42) scale(.65)" color="#fff4cf" />
          </g>
          <g transform="translate(111 160) scale(.81)">
            <circle cy="-29" r="33" fill="#4e3b39" />
            <use href="#portrait" color="#ffb948" />
            <path d="M-31-20Q-37-63-2-59Q34-65 32-21L17-35V-27L3-32V-26L-9-33V-26L-19-33Z" fill="#483534" />
          </g>
          <path d="M111 226C86 210 105 204 111 214 118 204 135 210 111 226" fill="#e7684c" />
        </g>
        <g transform="translate(199 267) rotate(-9)">
          <rect x="20" y="-10" width="25" height="13" rx="4" fill="#2a4a50" />
          <path d="M48 5 60-17H100L112 5" fill="#1d4d54" />
          <rect width="142" height="84" rx="14" fill="url(#ink)" />
          <rect y="13" width="142" height="49" rx="4" fill="#509486" />
          <circle cx="77" cy="40" r="36" fill="#fff0cd" />
          <circle cx="77" cy="40" r="30" fill="#213b48" />
          <circle cx="77" cy="40" r="20" fill="#40727a" />
          <circle cx="81" cy="37" r="12" fill="#182f38" />
          <circle cx="71" cy="31" r="6" fill="white" />
          <rect x="113" y="6" width="20" height="12" rx="3" fill="#fef3cf" />
          <circle cx="21" cy="28" r="6" fill="#ff815e" />
        </g>
        <use href="#spark" transform="translate(238 219)" />
        <use href="#spark" transform="translate(258 191) scale(.6)" />
        <use href="#leafy" transform="translate(533 326)" />
        <path d="M487 328H574L562 360H499" fill="#c96146" />
      </g>

      <!-- A stone bowl of bibimbap, metal chopsticks and banchan. -->
      <g v-else-if="lesson === 4">
        <circle cx="441" cy="182" r="142" fill="#fabe84" />
        <use href="#spark" transform="translate(310 108)" />
        <use href="#spark" transform="translate(337 80) scale(.55)" />
        <path d="M95 217 560 130V350H95Z" fill="url(#gingham)" />
        <g transform="translate(485 136) rotate(24)" stroke-width="7">
          <path d="M-12-96V89M11-92 0 89" stroke="#743f29" />
          <path d="M-12-81V-63M10-77 9-59" stroke="#f7b64a" />
        </g>
        <ellipse cx="421" cy="307" rx="143" ry="27" fill="#bc7752" opacity=".38" />
        <g transform="translate(412 184)">
          <path d="M-125 0Q-113 125 0 126Q114 125 125 0Z" fill="url(#ink)" />
          <path d="M-110 48Q-78 92 17 89M-97 72Q-83 91-56 99" stroke="#5b7977" stroke-width="4" fill="none" />
          <ellipse rx="126" ry="82" fill="#1e343a" stroke="#48686a" stroke-width="7" />
          <ellipse rx="114" ry="69" fill="#fff3d9" />
          <g transform="scale(1 .61)">
            <g
              v-for="(c, i) in [
                '#c14a2c',
                '#489069',
                '#db7d3d',
                '#754731',
                '#6ca047',
                '#efad45',
                '#b73729',
                '#406e4b',
              ]"
              :key="c"
              :transform="'rotate(' + i * 45 + ')'"
            >
              <path d="M-37-85Q-34-114 1-111T37-85L11-15H-10Z" :fill="c" />
              <path
                d="M-20-93-11-47M-9-96 2-44M9-99 21-59M24-94 25-76"
                fill="none"
                stroke="#fff0b4"
                stroke-width="7"
                opacity=".46"
              />
            </g>
            <path
              d="M-54-31Q-34-69 9-49Q67-60 61-9Q81 29 35 44Q-4 66-37 39Q-85 37-54-31Z"
              fill="#fffdf2"
              stroke="#f6d49e"
              stroke-width="3"
            />
            <circle r="32" fill="url(#gold)" />
            <path d="M-18-13Q-12-23 1-23" fill="none" stroke="#ffed91" stroke-width="5" />
          </g>
          <g
            v-for="i in 16"
            :key="i"
            :transform="
              'translate(' + Math.sin(i * 7) * 89 + ' ' + Math.cos(i * 7) * 54 + ') rotate(' + i * 67 + ')'
            "
          >
            <ellipse rx="4" ry="1.9" fill="#fff6c3" />
            <ellipse cx="6" cy="5" rx="3.7" ry="1.7" fill="#fff6c3" />
          </g>
        </g>
        <g transform="translate(265 275)">
          <path d="M-66 0Q-61 62 0 61Q62 61 66 0Z" fill="url(#sea)" />
          <ellipse rx="65" ry="35" fill="#fff1cd" stroke="#fffbee" stroke-width="6" />
          <g
            v-for="i in 7"
            :key="i"
            :transform="
              'translate(' + Math.cos(i * 4) * 32 + ' ' + Math.sin(i * 4) * 13 + ') rotate(' + i * 46 + ')'
            "
          >
            <rect
              x="-16"
              y="-11"
              width="35"
              height="25"
              rx="6"
              fill="url(#warm)"
              stroke="#be482c"
              stroke-width="2"
            />
            <path d="M-12-5h22M-8 2H8" stroke="#ffb268" stroke-width="4" />
          </g>
        </g>
        <g transform="translate(502 306) rotate(50)">
          <ellipse rx="29" ry="42" fill="#738887" />
          <ellipse rx="24" ry="35" fill="url(#shell)" />
          <path d="M0 27V165" stroke="#bf8657" stroke-width="13" />
        </g>
      </g>
      <!-- Morning light, a twin-bell alarm clock and breakfast. -->
      <g v-else-if="lesson === 5">
        <path d="M305 244V94A111 111 0 0 1 527 94V244" fill="#efd1a5" />
        <path d="M316 239V104A100 100 0 0 1 516 104V239" fill="#9ed8cf" />
        <circle cx="389" cy="93" r="45" fill="#fff1ab" />
        <use href="#cloudy" transform="translate(383 123) scale(.9)" />
        <path d="M416 6V211M317 102H515" stroke="#ffefca" stroke-width="9" />
        <path d="M75 263Q313 235 562 242V351H50" fill="#e69562" />
        <path d="M73 274H556M121 322H488M309 281H490M420 339H560" stroke="#f9c184" stroke-width="4" />
        <g transform="translate(423 189) rotate(8)">
          <path
            d="M-40 55-60 91M42 55 60 91M-66-90 66 84M65-92-40 50M0-70V-109M-11-111H11"
            stroke="#253f43"
            stroke-width="11"
          />
          <g v-for="i in [-1, 1]" :key="i" :transform="'scale(' + i + ' 1)'">
            <path
              d="M42-108Q77-126 98-76L97-55 33-100Z"
              fill="url(#warm)"
              stroke="#b4513e"
              stroke-width="4"
            />
            <path d="M61-104Q78-102 85-87" stroke="#ffc18c" stroke-width="6" fill="none" />
          </g>
          <circle r="89" fill="url(#warm)" stroke="#b74c36" stroke-width="4" />
          <use href="#clockface" />
          <path d="M115-73l18-10M114-56l17 3M-104-67l-18-9M-111-50l-19 5" stroke="#d2793f" stroke-width="6" />
        </g>
        <ellipse cx="305" cy="313" rx="108" ry="21" fill="#fed995" />
        <g transform="translate(294 239)">
          <path d="M-46 8Q-108-8-88 32Q-77 55-48 44" fill="none" stroke="#327b76" stroke-width="13" />
          <path d="M-60-11Q-62 70 0 70Q62 70 60-11Z" fill="url(#jade)" />
          <ellipse cy="-10" rx="58" ry="22" fill="#754429" stroke="#fff1cf" stroke-width="6" />
          <path d="M0 3Q-43-13-21-20Q-7-24 0-14Q14-27 27-20Q37-12 0 3" fill="#f6ce96" />
          <path
            d="M-28-42Q-13-58-26-70T-28-100M1-45Q14-62 0-74T0-101"
            fill="none"
            stroke="#fffaf0"
            stroke-width="7"
          />
        </g>
        <g transform="translate(485 309) rotate(-12)">
          <ellipse cy="18" rx="93" ry="26" fill="#ffefd4" />
          <path d="M-55 11V-25Q-83-60-17-66Q78-74 58-27V13Q19 33-55 11" fill="#b96239" />
          <path d="M-47 2V-33Q-62-58-6-59Q67-63 50-34V1Q18 18-47 2" fill="#ffcd75" />
          <rect x="-22" y="-44" width="44" height="31" rx="6" fill="#fffaac" />
        </g>
      </g>

      <!-- Shopping: striped awning, display window, shopping bags and a bow. -->
      <g v-else-if="lesson === 6">
        <path d="M268 334V91H567V334" fill="#d09c62" />
        <path d="M283 95H567V315H283Z" fill="url(#jade)" />
        <path d="M301 128H555V279H301" fill="#9cd1c3" />
        <path d="M300 222 378 126H422L300 272M443 225 525 126H556L452 265" fill="#d7ecde" opacity=".53" />
        <path d="M434 123V279M304 254H560" stroke="#23665e" stroke-width="9" />
        <path d="M180 309H560V353H150" fill="#f4b77c" />
        <g v-for="i in 8" :key="i" :transform="'translate(' + (210 + i * 44) + ' 65)'">
          <path d="M21 0H65L44 60V71a22 22 0 0 1-44 0V60Z" :fill="i % 2 ? 'url(#warm)' : 'url(#shell)'" />
          <path d="M0 60H44" stroke="#87382b" stroke-width="2" opacity=".2" />
        </g>
        <path d="M274 64H560" stroke="#bd623c" stroke-width="8" />
        <use href="#leafy" transform="translate(519 224) scale(.76)" />
        <path d="M488 233H548L539 251H497Z" fill="#ba654e" />
        <g transform="translate(333 184) rotate(-6)">
          <path d="M0 0H147L164 134H-12Z" fill="url(#gold)" />
          <path d="M0 0H29L29 134H-12Z" fill="#d57c43" />
          <path d="M52 17V-7A31 31 0 0 1 114-7V17" fill="none" stroke="#804534" stroke-width="7" />
          <path d="M121 17 144 52" stroke="#8f453a" stroke-width="2" />
          <path d="M117 55 139 42 160 45 159 64 133 81" fill="#fff3d2" />
          <circle cx="147" cy="52" r="4" fill="#bb6b3f" />
          <use href="#flower" transform="translate(83 78) scale(2)" color="#fff2db" />
        </g>
        <g transform="translate(229 245) rotate(7)">
          <path d="M0 0H81L103 96H-15Z" fill="url(#jade)" />
          <path d="M19 7V-5A23 23 0 0 1 65-5V7" fill="none" stroke="#fff7d7" stroke-width="6" />
          <path d="M44 67Q6 46 28 37Q39 34 44 44Q60 27 67 42Q73 52 44 67" fill="#ffe2a3" />
        </g>
        <g transform="translate(418 261)">
          <rect x="6" y="10" width="125" height="82" rx="5" fill="#cb5744" />
          <rect width="137" height="23" rx="5" fill="#f78364" />
          <rect x="57" width="25" height="94" fill="#ffedb5" />
          <path
            d="M69 0C-15-53 50-78 69 0 103-74 157-36 69 0Z"
            fill="none"
            stroke="#fff0c6"
            stroke-width="12"
          />
        </g>
      </g>
      <!-- A Seoul city bus at the riverside stop. -->
      <g v-else-if="lesson === 7">
        <circle cx="333" cy="115" r="62" fill="url(#gold)" />
        <use href="#cloudy" transform="translate(319 132) scale(.83)" />
        <use href="#birds" transform="translate(392 93)" />
        <path d="M58 269 225 156 267 183 363 151 444 177 569 100V322H40" fill="#93b6a6" />
        <g
          v-for="i in 15"
          :key="i"
          :transform="'translate(' + (154 + i * 28) + ' ' + (177 + Math.sin(i * 14) * 40) + ')'"
        >
          <rect width="29" height="126" :fill="['#ffe0b7', '#d89878', '#eabd8e'][i % 3]" />
          <path d="M8 9V90M19 9V90" stroke="#496579" opacity=".45" stroke-width="5" stroke-dasharray="7 6" />
        </g>
        <path d="M74 248H561V350H74" fill="#74c1c2" />
        <path d="M144 269H237M178 278H301" stroke="#fff0c0" stroke-width="4" />
        <path d="M64 299 562 261V350H50Z" fill="#526571" />
        <path d="M88 342 562 302" stroke="#ffcf79" stroke-width="6" stroke-dasharray="65 26" />
        <g transform="translate(253 157)">
          <path d="M0 0V154" stroke="#23424a" stroke-width="8" />
          <circle r="34" fill="#3a7ea0" stroke="#fff5de" stroke-width="6" />
          <rect x="-17" y="-20" width="34" height="38" rx="7" fill="#fff6da" />
          <rect x="-12" y="-13" width="24" height="16" rx="2" fill="#355467" />
          <path d="M-10 11h1m17 0h1" stroke="#3a7ea0" stroke-width="5" />
        </g>
        <g transform="translate(297 155) skewY(-5)">
          <ellipse cx="143" cy="169" rx="154" ry="16" fill="#193642" opacity=".5" />
          <g v-for="x in [36, 101, 215]" :key="x">
            <ellipse :cx="x" cy="150" rx="22" ry="31" fill="#16313c" />
            <ellipse :cx="x + 4" cy="150" rx="12" ry="19" fill="#789396" />
          </g>
          <path d="M0 136V16Q0-6 24-6H206L246 16V140L89 162Z" fill="#205b7a" />
          <path d="M89 13 200-5Q241-12 245 22L253 133Q256 154 234 156L91 162Z" fill="#358fb1" />
          <path d="M-1 97 90 111 250 100V123L90 135 0 119Z" fill="#fff2c9" />
          <path d="M7 14 79 24V94L7 82Z" fill="#1d3d53" />
          <path d="M29 19V86M54 21V89" stroke="#3989a9" stroke-width="6" />
          <path d="M104 36 231 25 238 88 104 96Z" fill="url(#ink)" />
          <path
            d="M113 77 150 32 188 29 141 93 112 95ZM168 91 216 26 229 25 181 91"
            fill="#679ca7"
            opacity=".64"
          />
          <path d="M105 24 105 17Q105 11 119 10L217 1Q231 1 231 14Z" fill="#173841" />
          <path d="M132 17 196 11" stroke="#ffda70" stroke-width="5" stroke-dasharray="7 4" />
          <path d="M94 36 78 27V54M242 33 256 27V50" stroke="#264353" stroke-width="7" fill="none" />
          <path d="M111 119H131M216 113H234" stroke="#fffbe3" stroke-width="12" />
          <path d="M159 141H193" stroke="#ffd255" stroke-width="13" />
        </g>
      </g>
      <!-- Telephone: rotary handset, coiled cord and a pair of speech balloons. -->
      <g v-else-if="lesson === 8">
        <circle cx="445" cy="219" r="159" fill="#b9dcd0" />
        <path d="M110 312Q363 278 560 286V350H100" fill="#e9b779" />
        <use href="#leafy" transform="translate(542 215) scale(1.2)" />
        <g transform="translate(274 83)">
          <path
            d="M0 0Q0-20 22-20H92Q112-20 112 0V25Q112 45 90 45H80L87 66 54 45H22Q0 45 0 24Z"
            fill="#298371"
          />
          <path d="M29 13h.1M55 13h.1M81 13h.1" stroke="#fffbdf" stroke-width="13" />
        </g>
        <g transform="translate(410 96)">
          <path
            d="M0 0Q0-12 13-12H71Q84-12 84 0V27Q84 39 71 39H40L17 54 20 39H13Q0 39 0 26Z"
            fill="#fff8de"
          />
          <path d="M19 7H65M19 21H45" stroke="#e6945f" stroke-width="5" />
        </g>
        <ellipse cx="401" cy="319" rx="152" ry="20" fill="#a0533b" opacity=".29" />
        <path d="M302 228Q224 207 243 271T305 319H355" fill="none" stroke="#29484a" stroke-width="7" />
        <ellipse
          v-for="i in 12"
          :key="i"
          :cx="244 + i * 7"
          :cy="318 - 25 * Math.exp(-i * 0.55)"
          rx="5"
          ry="13"
          :transform="'rotate(' + (-22 + i * 4) + ' ' + (244 + i * 7) + ' 318)'"
          fill="none"
          stroke="#29484a"
          stroke-width="4"
        />
        <g transform="translate(409 242)">
          <path d="M-102 69Q-104 84-87 84H88Q101 84 101 69" fill="#284348" />
          <path
            d="M-106 56-73-34Q-67-51-44-51H44Q65-51 72-36L105 53Q111 76 89 76H-87Q-109 76-106 56"
            fill="url(#warm)"
          />
          <path d="M-92 51-68-17M90 52 68-17" stroke="#bb3c30" stroke-width="6" fill="none" />
          <path d="M-67-47 64-47" stroke="#99382b" stroke-width="11" />
          <g transform="translate(0 12) scale(1 .83)">
            <circle r="64" fill="#9f3d31" />
            <circle r="58" fill="url(#shell)" />
            <circle
              v-for="i in 10"
              :key="i"
              cy="-44"
              r="9"
              :transform="'rotate(' + (i * 31 - 15) + ')'"
              fill="#80332c"
            />
            <circle r="28" fill="#f1995e" />
            <circle r="22" fill="#ffedc6" />
            <path d="M-13 0H13" stroke="#bf7763" stroke-width="4" />
          </g>
          <path
            d="M-125-48Q-124-89-56-93Q30-105 98-81Q129-71 129-33Q130-19 114-16L76-11Q60-9 58-22L53-42Q0-56-52-41L-56-22Q-58-9-76-11L-116-16Q-130-18-128-30Z"
            fill="url(#ink)"
          />
          <path d="M-99-71Q-34-99 63-81" stroke="#678890" stroke-width="7" fill="none" />
          <path d="M-125-34-61-28M63-28 127-34" stroke="#efae56" stroke-width="5" />
        </g>
        <path
          d="M270 186l-16-10M280 167l-10-18M533 165l9-19M544 180l14-9"
          stroke="#e45b3c"
          stroke-width="5"
        />
      </g>

      <!-- A summer shower, sun, rainbow, umbrella and puddles. -->
      <g v-else-if="lesson === 9">
        <path
          v-for="(color, i) in ['#f28d66', '#ffbd5a', '#f3db74', '#7cbd99', '#5aa2b7']"
          :key="color"
          :d="
            'M' +
            (233 + i * 12) +
            ' 226a' +
            (175 - i * 12) +
            ' ' +
            (175 - i * 12) +
            ' 0 0 1 ' +
            (350 - i * 24) +
            ' 0'
          "
          fill="none"
          :stroke="color"
          stroke-width="12.5"
        />
        <g transform="translate(450 136)">
          <path
            v-for="i in 12"
            :key="i"
            :transform="'rotate(' + i * 30 + ')'"
            d="M0-64V-52"
            stroke="#f3a542"
            stroke-width="6"
          />
          <circle r="44" fill="url(#gold)" />
        </g>
        <use href="#cloudy" transform="translate(478 148) scale(1.38)" />
        <use href="#cloudy" transform="translate(271 160) scale(.95)" />
        <path d="M38 274Q177 238 277 250T560 215V350H50Z" fill="#93bdad" />
        <path d="M58 312Q140 282 270 286T561 264V352H80" fill="#5e9d9f" />
        <g fill="#98d6cd">
          <ellipse cx="384" cy="316" rx="125" ry="14" />
          <ellipse cx="476" cy="342" rx="79" ry="8" />
          <ellipse cx="207" cy="292" rx="45" ry="6" />
        </g>
        <path
          v-for="i in 22"
          :key="i"
          :transform="'translate(' + (191 + ((i * 83) % 380)) + ' ' + (169 + ((i * 49) % 109)) + ')'"
          d="M3 0-4 14"
          fill="none"
          stroke="#44849a"
          stroke-width="3.5"
        />
        <g transform="translate(357 223) rotate(-13)">
          <path d="M0-108V75A19 19 0 0 1-38 75" stroke="#234953" stroke-width="8" fill="none" />
          <path d="M0 46V75A19 19 0 0 1-38 75" stroke="#faac4d" stroke-width="12" fill="none" />
          <path
            d="M-130 20Q-120-74 0-97Q118-79 130 20Q101-8 68 19Q32-9 0 20Q-34-8-67 19Q-96-10-130 20Z"
            fill="url(#warm)"
          />
          <path
            d="M-67 19Q-65-65 0-97V20Q-34-8-67 19M68 19Q67-74 0-97Q118-79 130 20Q101-8 68 19"
            fill="#fff2d5"
          />
          <circle v-for="i in 6" :key="i" :cx="20 + (i % 2) * 19" :cy="-51 + i * 8" r="3" fill="#ffdd99" />
        </g>
        <g
          v-for="x in [447, 489]"
          :key="x"
          :transform="'translate(' + x + ' ' + (x === 447 ? 250 : 261) + ')'"
        >
          <path d="M0 0H40V39Q71 38 70 59V65H3Z" fill="url(#gold)" stroke="#da803d" stroke-width="2" />
          <path d="M0 0H41" stroke="#f39541" stroke-width="9" />
          <path d="M3 65H70" stroke="#184651" stroke-width="8" />
          <use href="#flower" transform="translate(21 26) scale(.7)" color="#fff4cd" />
        </g>
        <use href="#spark" transform="translate(501 210) scale(.7)" />
      </g>

      <!-- Jeju holiday: basalt coast, beacon, tangerines and a packed case. -->
      <g v-else>
        <circle cx="350" cy="120" r="71" fill="url(#gold)" />
        <use href="#cloudy" transform="translate(286 143) scale(.76)" />
        <use href="#birds" transform="translate(398 89)" />
        <path d="M58 218 261 178 310 137 336 128 392 131 428 160 559 185V234H60" fill="#7aa59b" />
        <path d="M98 201H560V352H60" fill="url(#sea)" />
        <path
          d="M155 224h159M327 219h34m-34 42h125M180 254h66m171 24h123m-285-9h32"
          stroke="#b9f0d9"
          stroke-width="4"
        />
        <path d="M132 351Q262 276 435 302L560 281V351" fill="#f8db9d" />
        <g transform="translate(456 194)">
          <path d="M-16-88H16L28 22H-28Z" fill="#fff7de" />
          <path d="M-21-51H21L24-24H-24Z" fill="#df533d" />
          <path d="M-21-86V-108H21V-86" fill="#ffc95c" stroke="#40575a" stroke-width="6" />
          <path d="M-30-109 0-132 30-109M-32-86H32V-78H-32" fill="#ce4d3a" />
          <path d="M-6 20V-4H6V20" fill="#355058" />
          <path d="M-90 41Q-53 2-28 16Q-6-9 15 12Q50 2 78 41" fill="#405a5a" />
          <path d="M-95 41H80M-67 51H65" stroke="#d6f7e3" stroke-width="4" />
        </g>
        <path d="M535 331Q548 171 521 115" stroke="#855237" stroke-width="16" fill="none" />
        <path
          d="M536 307Q550 236 522 125"
          stroke="#bd7946"
          stroke-width="8"
          stroke-dasharray="9 7"
          fill="none"
        />
        <g transform="translate(521 109)" fill="url(#jade)">
          <path
            v-for="a in [-96, -38, 20, 77, 126]"
            :key="a"
            :transform="'rotate(' + a + ')'"
            d="M0 5Q-25-77-95-35L-68-30-75-22-49-20-58-15Q-26-17 0 5"
          />
        </g>
        <g transform="translate(262 229) rotate(-8)">
          <path d="M43 1V-15H104V1" stroke="#594232" stroke-width="10" fill="none" />
          <rect width="147" height="111" rx="19" fill="#b75737" />
          <rect
            x="-7"
            y="-6"
            width="147"
            height="110"
            rx="19"
            fill="url(#gold)"
            stroke="#d98042"
            stroke-width="4"
          />
          <path d="M18-4V103M111-4V103" stroke="#9b5335" stroke-width="13" />
          <path d="M12 42H24M105 42H117" stroke="#fdefc0" stroke-width="14" />
          <circle cx="56" cy="37" r="20" fill="#3b8988" stroke="#fff2d8" stroke-width="4" />
          <path d="M40 43 50 33 57 39 64 31 72 43" fill="#fff6cf" />
          <path d="M69 70l26-13 9 22-26 13Z" fill="#f26f56" stroke="#fff8de" stroke-width="3" />
        </g>
        <g transform="translate(454 316)">
          <circle r="36" fill="#f1892e" />
          <circle cx="50" cy="9" r="31" fill="#ffb630" />
          <path d="M0-32Q-15-67-51-47Q-30-21 0-32M48-17Q28-48 5-30Q17-9 48-17" fill="#256a50" />
          <path d="M-24-10l-3 10M31 2l-2 9" stroke="#ffd888" stroke-width="6" />
        </g>
      </g>
    </g>
  </svg>
</template>
