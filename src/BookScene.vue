<script setup lang="ts">
import { computed } from 'vue'
import {
  PhIdentificationCard,
  PhHandWaving,
  PhBowlFood,
  PhForkKnife,
  PhStorefront,
  PhBasket,
  PhEnvelopeOpen,
  PhConfetti,
  PhTram,
  PhTicket,
  PhBank,
  PhStamp,
  PhPhoneCall,
  PhChatDots,
  PhFirstAidKit,
  PhStethoscope,
  PhAirplaneTilt,
  PhSuitcaseRolling,
  PhWashingMachine,
  PhTShirt,
  PhGuitar,
  PhMusicNotes,
  PhCoffee,
  PhNewspaper,
  PhHeartbeat,
  PhBicycle,
  PhMaskHappy,
  PhMicrophoneStage,
  PhUserFocus,
  PhStar,
  PhCheers,
  PhUsersThree,
  PhHandHeart,
  PhFlower,
  PhGraduationCap,
  PhPencil,
  PhHandshake,
  PhChatCenteredText,
  PhHourglassMedium,
  PhClockCounterClockwise,
  PhHouseLine,
  PhCouch,
  PhPersonSimpleRun,
  PhSmiley,
  PhWrench,
  PhLightbulb,
  PhGameController,
  PhDiscoBall,
  PhClockAfternoon,
  PhCalendarDots,
  PhBooks,
  PhMagnifyingGlass,
  PhMoonStars,
  PhClover,
  PhPiggyBank,
  PhCreditCard,
  PhBalloon,
  PhHeadphones,
  PhTrain,
  PhTranslate,
  PhChatsCircle,
  PhBriefcase,
  PhBuildings,
  PhTent,
  PhTreeEvergreen,
  PhMicroscope,
  PhAtom,
  PhChartLineUp,
  PhCoins,
  PhFilmSlate,
  PhPalette,
  PhUsersFour,
  PhGift,
  PhStudent,
  PhNotebook,
  PhMountains,
  PhLeaf,
  PhGlobeHemisphereEast,
  PhHandsClapping,
  PhTrophy,
  PhMedal,
  PhHandCoins,
  PhHeart,
  PhGenderIntersex,
  PhScales,
  PhCheckSquare,
  PhPenNib,
  PhSoccerBall,
  PhSneakerMove,
  PhGlobe,
  PhAirplane,
  PhCastleTurret,
  PhScroll,
  PhHouse,
  PhTeaBag,
  PhRobot,
  PhRocketLaunch,
  PhCertificate,
} from '@phosphor-icons/vue'
const props = defineProps<{ book: number; lesson: number; title: string }>()
const subjects = [
  [PhIdentificationCard, PhHandWaving],
  [PhBowlFood, PhForkKnife],
  [PhStorefront, PhBasket],
  [PhEnvelopeOpen, PhConfetti],
  [PhTram, PhTicket],
  [PhBank, PhStamp],
  [PhPhoneCall, PhChatDots],
  [PhFirstAidKit, PhStethoscope],
  [PhAirplaneTilt, PhSuitcaseRolling],
  [PhWashingMachine, PhTShirt],
  [PhGuitar, PhMusicNotes],
  [PhCoffee, PhNewspaper],
  [PhHeartbeat, PhBicycle],
  [PhMaskHappy, PhMicrophoneStage],
  [PhUserFocus, PhStar],
  [PhCheers, PhUsersThree],
  [PhHandHeart, PhFlower],
  [PhGraduationCap, PhPencil],
  [PhHandshake, PhChatCenteredText],
  [PhHourglassMedium, PhClockCounterClockwise],
  [PhHouseLine, PhCouch],
  [PhPersonSimpleRun, PhSmiley],
  [PhWrench, PhLightbulb],
  [PhGameController, PhDiscoBall],
  [PhClockAfternoon, PhCalendarDots],
  [PhBooks, PhMagnifyingGlass],
  [PhMoonStars, PhClover],
  [PhPiggyBank, PhCreditCard],
  [PhBalloon, PhConfetti],
  [PhHeadphones, PhTrain],
  [PhTranslate, PhChatsCircle],
  [PhBriefcase, PhBuildings],
  [PhTent, PhTreeEvergreen],
  [PhMicroscope, PhAtom],
  [PhChartLineUp, PhCoins],
  [PhFilmSlate, PhPalette],
  [PhUsersFour, PhGift],
  [PhStudent, PhNotebook],
  [PhMountains, PhLeaf],
  [PhGlobeHemisphereEast, PhHandsClapping],
  [PhTrophy, PhMedal],
  [PhHandCoins, PhHeart],
  [PhGenderIntersex, PhScales],
  [PhCheckSquare, PhPenNib],
  [PhSoccerBall, PhSneakerMove],
  [PhGlobe, PhAirplane],
  [PhCastleTurret, PhScroll],
  [PhHouse, PhTeaBag],
  [PhRobot, PhRocketLaunch],
  [PhCertificate, PhBriefcase],
]
const pair = computed(() => subjects[(props.book - 2) * 10 + props.lesson - 1])
const palette = [
  ['#ffc685', '#ed8655', '#9cc3ae', '#317968', '#164749'],
  ['#f8ab8b', '#cf5c42', '#9abaad', '#386476', '#233a50'],
  ['#ffcf8c', '#c36548', '#9ebcca', '#487486', '#204955'],
  ['#f5ac78', '#d07155', '#a9b69b', '#548574', '#1d4850'],
  ['#ffc975', '#db744b', '#b8b4c9', '#6e7894', '#35435f'],
]
const c = computed(() => palette[(props.lesson + props.book * 2) % 5])
const city = computed(() =>
  [11, 13, 15, 16, 18, 22, 25, 27, 32, 34, 35, 36, 40, 42, 46, 52, 54, 56, 59, 60].includes(
    (props.book - 1) * 10 + props.lesson,
  ),
)
</script>
<template>
  <svg
    class="seoul postcard"
    :data-scene="book + '-' + lesson"
    viewBox="0 0 560 350"
    aria-hidden="true"
    stroke-linecap="round"
    stroke-linejoin="round"
  >
    <title>{{ title }}</title>
    <defs>
      <linearGradient id="veil">
        <stop offset=".11" stop-color="white" stop-opacity="0" />
        <stop offset=".55" stop-color="white" />
      </linearGradient>
      <mask id="fadeOut"><path fill="url(#veil)" d="M0 0H560V350H0z" /></mask>
      <linearGradient id="printSky" x2="0" y2="1">
        <stop :stop-color="c[0]" />
        <stop offset="1" stop-color="#fff1c9" />
      </linearGradient>
      <g id="pine">
        <path fill="currentColor" d="M-2 0v-14h-15l10-14h-7l9-13h-5l10-20 10 20H5l9 13H7l10 14H2V0z" />
      </g>
      <g id="cloud">
        <path fill="#fffbeb" d="M0 0q4-7 16-6a13 13 0 0 1 17-7q18-23 34 1q10-3 15 6 13-1 21 6Z" />
        <path stroke-width="2" stroke="#fffbeb" d="M19 6H59 M67 6h8" />
      </g>
    </defs>
    <g mask="url(#fadeOut)">
      <circle :cx="city ? 335 : 442" cy="132" r="81" :fill="c[0]" opacity=".6" />
      <use href="#cloud" x="225" y="136" />
      <use href="#cloud" x="470" y="91" />
      <path
        d="M202 90q9-1 13 6q2-8 12-9m15-16q6 0 10 4q3-7 9-7m247 54q8-1 13 5q2-6 11-8"
        fill="none"
        :stroke="c[1]"
        stroke-width="2.8"
      />
      <path :fill="c[0]" d="M10 294l186-93 53 8 78-54 140 46 93-61v210H10z" />
      <path :fill="c[2]" d="M10 303l195-66 73-45 145 41 137-55v172H10z" />
      <g v-if="city">
        <g
          v-for="i in 20"
          :key="i"
          :transform="'translate(' + (86 + 24 * i) + ' ' + (180 + ((lesson * i * 11 + i * i * 3) % 80)) + ')'"
        >
          <path :fill="i % 2 ? c[1] : c[3]" d="M0 0h23v115H0z" />
          <path d="M0 0h15v115H0z" fill="#fff0d1" opacity=".42" />
          <path d="M5 8v61M12 8v54" stroke-dasharray="4 4" stroke="#fff3d3" stroke-width="3" />
        </g>
      </g>
      <g v-else>
        <use
          v-for="i in 23"
          :key="i"
          href="#pine"
          :color="c[3]"
          :transform="
            'translate(' +
            (145 + i * 19) +
            ' ' +
            (272 + Math.cos(i * 0.35) * 27) +
            ') scale(' +
            (0.55 + ((i * lesson) % 8) / 10) +
            ')'
          "
        />
      </g>
      <path :fill="c[3]" d="M10 303Q145 253 268 269T560 221V350H10Z" />
      <path fill="#fff2cb" opacity=".7" d="M30 295h315v55H30z" />
      <path :fill="c[4]" d="M0 349q126-48 272-35t288-53v89H0Z" />
      <g :transform="'translate(393 208) rotate(' + (lesson % 2 ? 9 : -7) + ')'">
        <rect x="-90" y="-101" width="195" height="224" rx="9" fill="#613d26" opacity=".22" />
        <rect x="-97" y="-108" width="194" height="223" rx="8" fill="#fffdf0" />
        <rect x="-86" y="-97" width="172" height="173" rx="4" fill="url(#printSky)" />
        <circle cy="-15" r="66" fill="#fff5dc" />
        <path :fill="c[2]" d="M-86 29q50-20 89 3t83-8v52H-86z" />
        <path :fill="c[3]" d="M-86 46q46 17 85 4t87-9v35H-86z" />
        <component :is="pair[0]" x="-58" y="-72" width="116" height="116" :color="c[4]" weight="duotone" />
        <path :stroke="c[1]" d="M-71 92H1m10 0h10" stroke-width="4" />
        <g :transform="'rotate(' + (lesson % 2 ? -11 : 8) + ')'">
          <path fill="#e9ba78" opacity=".78" d="M-46-119h91l-3 5 4 5-3 5 3 6-4 7h-88l4-7-4-6 3-5-3-5 4-2Z" />
          <path d="M-37-116h74m-65 18h49" stroke="#fff5de" opacity=".5" stroke-width="2" />
        </g>
      </g>
      <g
        v-for="i in 8"
        :key="'leaf' + i"
        :transform="'translate(' + (541 + 4 * i) + ' 359) rotate(' + (-59 + i * 8) + ')'"
      >
        <path :fill="i % 2 ? c[3] : c[4]" :d="'M0 0Q-37 -60 0 -' + (73 + i * 10) + 'Q27 -72 0 0Z'" />
        <path stroke="#fff0be" opacity=".6" stroke-width="1.5" d="M0 0V-64" />
      </g>
      <g :transform="'translate(' + (lesson % 2 ? 294 : 481) + ' 284) rotate(-13)'">
        <circle r="52" cx="2" cy="5" fill="#5e392b" opacity=".21" />
        <circle r="51" fill="#fff8df" />
        <circle r="45" :fill="c[1]" />
        <circle r="40" fill="none" stroke="#ffedb5" stroke-dasharray="2 5" stroke-width="2" />
        <component :is="pair[1]" x="-31" y="-31" width="62" height="62" color="#fff9df" weight="fill" />
      </g>
      <g
        v-for="i in 13"
        :key="i"
        :transform="'translate(' + (115 + i * 11) + ' ' + (328 + 13 * Math.cos(i * 3)) + ')'"
      >
        <circle :r="4 + (i % 6)" :fill="i % 2 ? c[0] : c[1]" />
        <circle r="2" fill="#fff0c3" />
      </g>
    </g>
  </svg>
</template>
