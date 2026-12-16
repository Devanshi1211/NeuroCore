import './TeamCard.css';

export default function TeamCard({ name, role, photo, description }) {
  return (
    <div className="team-card">
      <div className="team-photo-wrapper">
        <img src={photo} alt={name} className="team-photo" />
      </div>
      <div className="team-info">
        <h3 className="team-name">{name}</h3>
        <p className="team-role">{role}</p>
        {description && <p className="team-desc">{description}</p>}
      </div>
    </div>
  );
}
