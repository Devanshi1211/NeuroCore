import './Container.css';

export default function Container({ children, className = '' }) {
  return (
    <div className={`global-container ${className}`}>
      {children}
    </div>
  );
}
