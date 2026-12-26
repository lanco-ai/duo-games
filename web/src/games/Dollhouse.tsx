// All doors, drawers and hiding points use the same side-on scale.
export function Furniture({ name, icon }: { name: string; icon: string }) {
  const art = () => {
    if (/沙发|椅|长凳/.test(name))
      return (
        <>
          <rect x="7" y="10" width="38" height="24" rx="7" fill="#ce6353" />
          <path d="M12 15H40V28H12Z" fill="#f69570" />
          <path d="M26 15V28" />
          <rect x="4" y="23" width="44" height="13" rx="5" fill="#de684e" />
          <path d="M12 26H40V31H12Z" fill="#ffc68c" />
          <path d="M10 36V39M42 36V39" stroke-width="4" />
        </>
      );
    if (/帘|窗台|帷幕|幕布/.test(name))
      return (
        <>
          <rect x="8" y="5" width="36" height="31" rx="2" fill="#83cbd2" />
          <path d="M10 21H42M26 5V36M5 36H47" />
          <path
            d="M5 6H20L12 22L17 36H5ZM47 6H32L40 22L35 36H47Z"
            fill="#d95860"
          />
          <path
            d="M3 4H49M5 23H13M39 23H47"
            stroke-width="3"
            stroke="#cc8637"
          />
        </>
      );
    if (/茶几|餐桌|料理台|灶台/.test(name))
      return (
        <>
          <path d="M9 22H43V39H38V27H14V39H9Z" fill="#a96632" />
          <rect x="4" y="17" width="44" height="7" rx="2" fill="#edb067" />
          <path
            d="M12 10H23V14Q18 20 12 14ZM23 11Q30 11 22 15"
            fill="#fff5cb"
          />
          <path d="M30 17V13Q34 8 40 13V17Z" fill="#eb7352" />
        </>
      );
    if (/书柜|书箱|工具架|食材架|玩偶柜|茶柜/.test(name))
      return (
        <>
          <path d="M6 39V4H46V39Z" fill="#a2653c" />
          {[0, 16].map((y) => (
            <g transform={"translate(0 " + y + ")"}>
              <path d="M10 8H42V19H10" fill="#673d2b" />
              {["#ffcf62", "#77c8ba", "#ea745c", "#fff3c0"].map((col, i) => (
                <path
                  transform={"translate(" + 7 * i + " 0)"}
                  d="M12 19V9H18V19Z"
                  fill={col}
                />
              ))}
            </g>
          ))}
        </>
      );
    if (/地毯/.test(name))
      return (
        <>
          <path d="M11 9H41L49 35H3Z" fill="#c45253" />
          <path d="M14 13H38L43 31H9Z" fill="#ffcb6d" />
          <path d="M15 23L26 16L37 23L26 29Z" fill="#57a599" />
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <path transform={"translate(" + i * 7 + " 0)"} d="M8 35V38" />
          ))}
        </>
      );
    if (/床底|睡袋/.test(name))
      return (
        <>
          <rect x="5" y="5" width="42" height="28" rx="4" fill="#86543f" />
          <rect x="9" y="12" width="16" height="8" rx="3" fill="#fff6de" />
          <rect x="27" y="12" width="16" height="8" rx="3" fill="#fff6de" />
          <rect x="4" y="19" width="44" height="16" rx="3" fill="#937bbf" />
          <path d="M6 24H46" stroke="#f6cefa" stroke-width="4" />
          <path d="M8 35V39M44 35V39" stroke-width="4" />
        </>
      );
    if (/冰箱|洗衣/.test(name))
      return (
        <>
          <rect x="10" y="4" width="32" height="35" rx="3" fill="#dae9e1" />
          <path d="M10 14H42M15 9H21" />
          {name.includes("冰箱") ? (
            <path d="M16 18V26" stroke-width="3" />
          ) : (
            <circle cx="26" cy="26" r="10" fill="#7eb3c7" />
          )}
        </>
      );
    if (/门后|后台门|衣柜|隔间|穿衣镜/.test(name))
      return (
        <>
          <rect x="11" y="4" width="30" height="34" rx="2" fill="#9f5b39" />
          <path
            d="M15 8H37V33H15Z"
            fill={name.includes("镜") ? "#87c3cf" : "#d3995c"}
          />
          <path d="M26 8V33" />
          <circle cx="32" cy="22" r="2" fill="#f7c961" />
        </>
      );
    if (/柜|箱|篮子/.test(name))
      return (
        <>
          <path d="M19 12V7H33V12" stroke-width="3" />
          <rect x="6" y="11" width="40" height="26" rx="4" fill="#b87542" />
          <path d="M6 23H46M13 12V36M39 12V36" />
          <rect x="22" y="19" width="8" height="8" fill="#ffdc6f" />
        </>
      );
    if (/花架|布景/.test(name))
      return (
        <>
          <path
            d="M25 29Q-7 10 12 10Q19 8 25 29Q13 -9 31 4Q40 9 25 29Q48 -1 46 15Q44 26 25 29"
            fill="#53a353"
          />
          <path d="M11 25H41L37 38H15Z" fill="#e77e54" />
        </>
      );
    return (
      <text x="26" y="32" font-size="30" text-anchor="middle" stroke="none">
        {icon}
      </text>
    );
  };
  return (
    <svg
      viewBox="0 0 52 42"
      aria-hidden="true"
      stroke="#53342c"
      fill="none"
      stroke-width="1.9"
      stroke-linejoin="round"
      stroke-linecap="round"
    >
      <ellipse cx="26" cy="38" rx="22" ry="3" fill="#291f2c4d" stroke="none" />
      {art()}
    </svg>
  );
}
export function RoomInterior({
  index,
  night,
}: {
  index: number;
  night: boolean;
}) {
  const tint = (
    night
      ? ["#7c558e", "#546ca1", "#a94254", "#976245"]
      : ["#e59660", "#9585c2", "#72b893", "#70b9c6"]
  )[index];
  return (
    <>
      <path d="M0 0H100V55H0Z" fill={tint} />
      {Array.from({ length: 11 }, (_, i) => (
        <path
          d={"M" + i * 10 + " 0V55"}
          stroke="#fff1bf"
          opacity=".18"
          stroke-width="3"
        />
      ))}
      <path
        d="M0 54H100M0 98H100M0 0V100M100 0V100"
        stroke="#683f34"
        stroke-width="4"
      />
      <path d="M0 57H100M0 71H100M0 84H100" stroke="#492d22" opacity=".26" />
      <path
        d="M14 55L0 92M37 54L26 99M63 54L74 99M86 54L100 92"
        stroke="#492d22"
        opacity=".24"
      />
      <ellipse
        cx="50"
        cy="75"
        rx="34"
        ry="14"
        fill={tint}
        stroke="#ffe2a1"
        stroke-width="1.5"
      />
      <path d="M0 3H100" stroke="#6c4535" stroke-width="6" />
      {[12, 88].map((x) => (
        <g transform={"translate(" + x + " 0)"}>
          <path d="M0 3V10" stroke="#6b432e" stroke-width="1.5" />
          <circle cy="10" r="3" fill="#ffed9e" />
          <path d="M-5 10Q0 2 5 10Z" fill="#95523d" />
        </g>
      ))}
    </>
  );
}
