import { cn } from '@/utils/cn'

export function PageContainer({ children, className, ...props }) {
  return (
    <div
      className={cn(
        'mx-auto w-full max-w-[1480px] px-4 pb-20 pt-6 sm:px-6 sm:pt-8 lg:px-10 lg:pt-10',
        className,
      )}
      {...props}
    >
      {children}
    </div>
  )
}

export default PageContainer
