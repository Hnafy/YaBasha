export function Logo({ className = 'h-12 w-12', alt = 'شعار يا باشا' }) {
  return <img src="/logo.png" alt={alt} className={`${className} object-contain`} />
}
