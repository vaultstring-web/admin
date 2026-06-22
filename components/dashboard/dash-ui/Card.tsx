interface CardProps {

  children: React.ReactNode;

  title?: string;

  subtitle?: string;

  className?: string;

}



export const Card = ({ 

  children, 

  title, 

  subtitle, 

  className = '' 

}: CardProps) => {

  return (

    <div className={`vs-data-card flex flex-col ${className}`}>

      {(title || subtitle) && (

        <div className="border-b border-border/60 px-5 py-4">

          {title && <h3 className="text-sm font-medium text-foreground">{title}</h3>}

          {subtitle && <p className="mt-1 text-xs text-muted-foreground">{subtitle}</p>}

        </div>

      )}

      <div className="flex-1 p-5">

        {children}

      </div>

    </div>

  );

};

