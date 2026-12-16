import { Link } from 'react-router-dom';
import './Button.css';

export default function Button({ children, to, variant = 'primary', className = '', onClick }) {
  const btnClass = `btn btn-${variant} ${className}`;
  
  if (to) {
    return <Link to={to} className={btnClass}>{children}</Link>;
  }
  
  return (
    <button className={btnClass} onClick={onClick}>
      {children}
    </button>
  );
}
