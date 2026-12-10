
import { ArrowUpRight } from "lucide-react";

function StatCard({ title, value, change, icon: Icon, color, onClick, hint }) {
  const Wrapper = onClick ? "button" : "div";
  return (
    <Wrapper className={`stat-card${onClick ? " stat-card-clickable" : ""}`} onClick={onClick} type={onClick ? "button" : undefined} aria-label={onClick ? `${title}: ${value}. ${hint || "Open details"}` : undefined}>
      <div className="stat-card-top">
        <span>{title}</span>
        <div className="stat-card-tools">
          <div className={`stat-icon ${color}`}><Icon size={19} /></div>
          {onClick && <ArrowUpRight className="stat-card-arrow" size={16} />}
        </div>
      </div>

      <h2>{value}</h2>

      {hint ? <p className="stat-change stat-card-hint">{hint}</p> : <p className="stat-change"><span>{change}</span> compared to last month</p>}
    </Wrapper>
  );
}

export default StatCard;
