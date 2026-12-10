import type { RefObject } from "react";

export type AuroraMode = "normal" | "loading" | "error" | "success";

export function AuroraBackground({
  mode,
  rootRef,
}: {
  mode: AuroraMode;
  rootRef: RefObject<HTMLDivElement | null>;
}) {
  return (
    <div
      aria-hidden="true"
      className={`aurora-scene aurora-scene-${mode}`}
      ref={rootRef}
    >
      <div className="aurora-sky-glow" />
      <div className="aurora-curtain aurora-curtain-one" />
      <div className="aurora-curtain aurora-curtain-two" />
      <div className="aurora-curtain aurora-curtain-three" />
      <div className="aurora-horizon-glow" />
      <svg
        className="aurora-landscape"
        viewBox="0 0 1440 900"
        preserveAspectRatio="xMidYMax slice"
      >
        <defs>
          <linearGradient id="mountain-back" x1="0" x2="1" y1="0" y2="1">
            <stop offset="0" stopColor="#83e8e4" stopOpacity=".5" />
            <stop offset=".38" stopColor="#344a68" />
            <stop offset="1" stopColor="#080e1c" />
          </linearGradient>
          <linearGradient id="mountain-mid" x1="0" x2=".8" y1="0" y2="1">
            <stop offset="0" stopColor="#6d9cae" stopOpacity=".8" />
            <stop offset=".22" stopColor="#263a54" />
            <stop offset="1" stopColor="#080d19" />
          </linearGradient>
          <linearGradient id="mountain-front" x1="0" x2="1" y1="0" y2="1">
            <stop offset="0" stopColor="#55e4dc" stopOpacity=".62" />
            <stop offset=".18" stopColor="#31415b" />
            <stop offset=".58" stopColor="#111a2c" />
            <stop offset="1" stopColor="#060a14" />
          </linearGradient>
          <linearGradient id="water-reflection" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor="#48ded7" stopOpacity=".5" />
            <stop offset=".4" stopColor="#a855f7" stopOpacity=".2" />
            <stop offset="1" stopColor="#050914" stopOpacity="0" />
          </linearGradient>
          <filter id="landscape-glow" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="16" />
          </filter>
        </defs>
        <path
          className="aurora-water-glow"
          d="M0 550 Q240 515 480 555 T960 545 T1440 552 V900 H0Z"
          fill="url(#water-reflection)"
          filter="url(#landscape-glow)"
        />
        <path
          className="aurora-waterline"
          d="M0 590 Q180 574 360 591 T720 587 T1080 593 T1440 580"
          fill="none"
          stroke="#72ece6"
          strokeOpacity=".48"
          strokeWidth="2"
        />
        <path
          className="aurora-mountain aurora-mountain-back"
          d="M0 578 78 514 126 537 207 456 265 531 329 501 390 545 468 428 530 526 588 480 662 549 735 438 804 527 885 473 957 538 1042 419 1090 502 1170 464 1254 538 1332 446 1381 516 1440 484 1440 680 0 680Z"
          fill="url(#mountain-back)"
        />
        <path
          className="aurora-mountain aurora-mountain-middle"
          d="M0 574 58 550 111 565 166 514 209 550 281 523 333 566 402 495 449 549 507 532 572 574 635 508 695 560 759 535 819 575 882 505 939 551 1004 516 1070 565 1124 535 1191 569 1253 506 1302 551 1368 522 1440 556 1440 715 0 715Z"
          fill="url(#mountain-mid)"
        />
        <path
          className="aurora-mountain aurora-mountain-front"
          d="M0 585 45 568 91 585 146 550 198 584 252 561 314 594 363 552 420 587 485 566 543 600 607 556 667 592 728 563 788 601 854 555 914 588 978 561 1036 599 1105 557 1164 590 1232 558 1290 596 1354 565 1400 587 1440 568 1440 760 0 760Z"
          fill="url(#mountain-front)"
        />
        <path
          className="aurora-water-ripple"
          d="M0 662 Q180 644 360 664 T720 658 T1080 667 T1440 650 V900 H0Z"
          fill="url(#water-reflection)"
          opacity=".5"
        />
        <path d="M0 713 Q210 696 420 714 T840 710 T1260 716 T1440 704" fill="none" stroke="#70deda" strokeOpacity=".22" />
        <path d="M0 758 Q180 746 360 760 T720 753 T1080 762 T1440 750" fill="none" stroke="#b477ef" strokeOpacity=".2" />
        <path d="M0 812 Q240 800 480 814 T960 808 T1440 817" fill="none" stroke="#7bdcde" strokeOpacity=".14" />
      </svg>
      <div className="aurora-grain" />
    </div>
  );
}
