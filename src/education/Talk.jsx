import "./talk.css";

/** Nhân vật nói trong đám mây; phần chọn đặt ngay bên dưới, không có thẻ bao quanh. `say` đổi thì mây nảy lại. */
export default function Talk({ id, say, children, mate = "geminus" }) {
  return (
    <div className="talk">
      <div className="talk-cloud" key={say} aria-live="polite">
        <h2 id={id}>{say}</h2>
        {children}
      </div>
      <img className="talk-mate" src={`/edu/zodiac/3d/${mate}.webp`} alt="" width="150" height="150" />
    </div>
  );
}
