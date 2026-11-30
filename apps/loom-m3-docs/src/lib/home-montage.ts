import { gsap } from 'gsap'
import { MotionPathPlugin } from 'gsap/MotionPathPlugin'

gsap.registerPlugin(MotionPathPlugin)

export function createHomeTimeline(stage: HTMLElement) {
  const select = gsap.utils.selector(stage)
  const scenes = select('[data-scene]')
  const hold = .48
  const timeline = gsap.timeline({ paused: true, repeat: -1, defaults: { ease: 'power3.inOut' } })

  const cut = (scene: string) => {
    timeline.addLabel(scene, timeline.duration() + hold)
      .set(scenes, {
        visibility: (_: number, layer: HTMLElement) => layer.dataset.scene === scene ? 'visible' : 'hidden',
      }, scene)
  }

  timeline
    .addLabel('passage', 0)
    .to(select('.home-passage-inlet'), {
      keyframes: [
        { xPercent: 11, scaleX: .94, rotation: -6, duration: .39, ease: 'power2.out' },
        { xPercent: -3, scaleX: 1, rotation: -13, duration: .84, ease: 'back.out(1.15)' },
      ],
    }, 'passage')
    .to(select('.home-passage-pulse'), {
      motionPath: [
        { xPercent: -10, yPercent: 6, rotation: -6, scaleX: .58, scaleY: .83 },
        { xPercent: 39, yPercent: -12, rotation: -13, scaleX: 1.03, scaleY: 1.15 },
        { xPercent: 102, yPercent: 5, rotation: 8, scaleX: 1.28, scaleY: .43 },
        { xPercent: 152, yPercent: 15, rotation: 23, scaleX: .63, scaleY: .76 },
        { xPercent: 163, yPercent: 9, rotation: 15, scaleX: .43, scaleY: .64 },
      ],
      duration: 2.27,
      ease: 'sine.inOut',
    }, 'passage+=.13')
    .to(select('.home-passage-core'), {
      keyframes: [
        { xPercent: -10, scaleX: .86, duration: .39, ease: 'sine.inOut' },
        { xPercent: 60, rotation: -8, scaleX: 1.24, duration: .85, ease: 'sine.inOut' },
        { xPercent: 36, rotation: 6, scaleX: 1, duration: .61, ease: 'power3.out' },
      ],
    }, 'passage+=.47')
    .to(select('.home-passage-outlet'), {
      keyframes: [
        { xPercent: 10, rotation: 18, scaleX: .91, duration: .32, ease: 'power2.out' },
        { xPercent: -3, rotation: 11, scaleX: 1, duration: .67, ease: 'back.out(1.2)' },
      ],
    }, 'passage+=1.39')

  cut('balance')
  timeline
    .to(select('.home-balance-slope'), {
      keyframes: [
        { rotation: -17, duration: .37, ease: 'power2.out' },
        { rotation: 14, duration: 1.29, ease: 'power2.inOut' },
        { rotation: 8, duration: .76, ease: 'power3.out' },
      ],
    }, 'balance')
    .to(select('.home-balance-disc'), {
      keyframes: [
        { xPercent: -9, yPercent: 8, rotation: -16, scaleX: 1.08, scaleY: .94, duration: .34, ease: 'power2.out' },
        { xPercent: 87, yPercent: -72, rotation: 96, scaleX: .95, scaleY: 1.06, duration: .83, ease: 'power2.inOut' },
        { xPercent: 160, yPercent: -24, rotation: 180, scaleX: 1.14, scaleY: .86, duration: .54, ease: 'power2.in' },
        { xPercent: 167, yPercent: -40, rotation: 195, scaleX: .98, scaleY: 1.04, duration: .28, ease: 'power2.out' },
        { xPercent: 172, yPercent: -34, rotation: 205, scaleX: 1, scaleY: 1, duration: .43, ease: 'power3.out' },
      ],
    }, 'balance+=.12')
    .to(select('.home-balance-slope'), {
      keyframes: [
        { scaleY: .93, duration: .13, ease: 'power2.in' },
        { scaleY: 1, duration: .52, ease: 'power3.out' },
      ],
    }, 'balance+=1.73')
    .to(select('.home-balance-seed'), {
      keyframes: [
        { xPercent: -62, yPercent: 23, rotation: -6, duration: .62, ease: 'power2.inOut' },
        { xPercent: -172, yPercent: 115, rotation: -77, duration: .64, ease: 'power2.in' },
        { xPercent: -185, yPercent: 106, rotation: -59, duration: .63, ease: 'back.out(1.3)' },
      ],
    }, 'balance+=.78')

  cut('arrange')
  timeline
    .to(select('.home-tile-petal'), { xPercent: 17, yPercent: 18, scaleX: .87, duration: .94, ease: 'back.out(1.35)' }, 'arrange+=.08')
    .to(select('.home-tile-window'), { xPercent: -10, yPercent: 25, scaleY: 1.13, duration: .97, ease: 'back.out(1.25)' }, 'arrange+=.32')
    .to(select('.home-tile-arc'), { xPercent: 23, yPercent: -29, scaleX: 1.32, duration: 1.15, ease: 'back.out(1.35)' }, 'arrange+=.72')
    .to(select('.home-tile-petal > span'), {
      keyframes: [
        { rotation: -18, scale: 1.08, duration: .36, ease: 'power2.out' },
        { rotation: 110, scale: .79, duration: .96, ease: 'back.out(1.2)' },
      ],
    }, 'arrange+=.21')
    .to(select('.home-tile-window > span'), {
      keyframes: [
        { rotation: 37, scaleX: 1.1, scaleY: .87, duration: .41, ease: 'power2.out' },
        { rotation: -27, scaleX: .65, scaleY: 1.18, duration: 1.01, ease: 'back.out(1.3)' },
      ],
    }, 'arrange+=.52')
    .to(select('.home-tile-mark'), {
      rotation: 22, xPercent: 28, scale: 1.17, duration: .78, stagger: .15, ease: 'power3.out',
    }, 'arrange+=.83')
    .to(select('.home-tile-arc span'), {
      keyframes: [
        { yPercent: -2, scaleY: 1.22, duration: .76, ease: 'power3.out' },
        { yPercent: 13, scaleY: 1.04, duration: .49, ease: 'power3.out' },
      ],
    }, 'arrange+=1.08')

  cut('bloom')
  timeline
    .to(select('.home-bloom-leaf'), { xPercent: 17, yPercent: -13, scaleY: 1.19, duration: 1.47, ease: 'back.out(1.35)' }, 'bloom')
    .to(select('.home-bloom-flower'), {
      keyframes: [
        { rotation: -54, scale: .92, duration: .44, ease: 'power2.out' },
        { rotation: 35, scale: 1.07, duration: 1.11, ease: 'power2.inOut' },
        { rotation: 27, scale: 1, duration: .69, ease: 'power3.out' },
      ],
    }, 'bloom+=.18')
    .to(select('.home-bloom-petal'), { scaleY: 1.05, scaleX: 1.11, stagger: .115, duration: 1, ease: 'back.out(1.5)' }, 'bloom+=.49')
    .to(select('.home-bloom-center'), { scale: 1.22, duration: .72, ease: 'back.out(1.5)' }, 'bloom+=1.2')

  cut('ripple')
  timeline
    .to(select('.home-ripple-reflection'), {
      keyframes: [
        { scaleX: .85, scaleY: .92, opacity: .76, duration: .52, ease: 'power2.out' },
        { scaleX: 1.28, scaleY: 1.08, opacity: .58, duration: 1.27, ease: 'sine.out' },
      ],
    }, 'ripple+=.58')
    .to(select('.home-ripple-ring'), {
      scaleX: 1.04, scaleY: 1.09, stagger: { each: .18, from: 'end' }, duration: 1.34, ease: 'power2.out',
    }, 'ripple+=.58')
    .to(select('.home-ripple-pulse'), {
      keyframes: [
        { xPercent: -28, yPercent: -41, rotation: 26, scaleY: .87, duration: .46, ease: 'power2.in' },
        { xPercent: -66, yPercent: -291, rotation: -21, scaleY: 1.12, duration: .91, ease: 'power3.out' },
        { xPercent: -79, yPercent: -242, rotation: 8, scaleY: 1, duration: .66, ease: 'power3.out' },
      ],
    }, 'ripple+=.43')
    .to(select('.home-ripple-leaf'), {
      keyframes: [
        { yPercent: -27, rotation: 7, duration: .34, ease: 'sine.out' },
        { yPercent: -9, xPercent: -24, rotation: 26, duration: .83, ease: 'sine.inOut' },
      ],
    }, 'ripple+=.96')

  cut('eclipse')
  timeline
    .to(select('.home-eclipse-wash'), {
      rotation: -6, xPercent: 13, yPercent: 5, duration: 2.13, ease: 'sine.inOut',
    }, 'eclipse')
    .to(select('.home-eclipse-orbit'), {
      rotation: -8, xPercent: -9, yPercent: 4, duration: 2.27, ease: 'sine.inOut',
    }, 'eclipse+=.12')
    .to(select('.home-eclipse-band'), {
      xPercent: -12, yPercent: 3, scale: 1.05, duration: 1.34, ease: 'sine.inOut',
    }, 'eclipse+=.61')
    .to(select('.home-eclipse-disc'), {
      '--eclipse-shadow-x': '45%', '--eclipse-shadow-y': '56%', duration: 2.15, ease: 'sine.inOut',
    }, 'eclipse+=.24')

  return timeline.repeatDelay(hold)
}
