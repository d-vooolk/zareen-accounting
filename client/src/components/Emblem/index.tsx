interface Props {
  className?: string;
}

/** Огранка «маркиз» — линейный рисунок камня */
export const Emblem = ({ className }: Props) => (
  <svg
    className={className}
    viewBox="0 0 120 220"
    fill="none"
    stroke="currentColor"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M60 4C96 44 114 78 114 110s-18 66-54 106C24 176 6 142 6 110S24 44 60 4Z" vectorEffect="non-scaling-stroke" />
    <path d="M60 58 84 84v52l-24 26-24-26V84Z" vectorEffect="non-scaling-stroke" />
    <path
      d="M60 4v54M60 162v54M60 4 36 84M60 4l24 80M60 216l-24-80M60 216l24-80M6 110l30-26M6 110l30 26M114 110 84 84M114 110l-30 26M24 54l12 30M96 54 84 84M24 166l12-30M96 166l-12-30M60 58 36 136M60 58l24 78M60 162 36 84M60 162l24-78"
      vectorEffect="non-scaling-stroke"
    />
  </svg>
);
