import './SectionTitle.css';

export default function SectionTitle({ title, subtitle, alignment = 'center' }) {
  return (
    <div className={`section-title-wrapper align-${alignment}`}>
      <h2 className="section-title">{title}</h2>
      {subtitle && <p className="section-subtitle">{subtitle}</p>}
    </div>
  );
}
