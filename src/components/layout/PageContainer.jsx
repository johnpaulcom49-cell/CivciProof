import { cn } from '@/utils/cn'

export function PageContainer({ children, className, ...props }) {
  return (
    <div
      className={cn(
        'mx-auto w-full max-w-[1480px] px-4 pb-16 pt-6 sm:px-6 lg:px-9 lg:pt-9',
        className,
      )}
      {...props}
    >
      {children}
    </div>
  )
}

export default PageContainer
