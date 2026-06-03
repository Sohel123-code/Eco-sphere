import { useInView } from '../../hooks/useAnimations';
import './SectionHeader.css';

export default function SectionHeader({ tag, title, description, light = false }) {
    const [ref, isInView] = useInView();

    return (
        <div ref={ref} className={`section-header ${isInView ? 'visible' : ''}`}>
            <span className={`section-header__tag ${light ? 'section-header__tag--light' : ''}`}>
                {tag}
            </span>
            <h2 className={`section-header__title ${light ? 'section-header__title--light' : ''}`}>
                {title}
            </h2>
            {description && (
                <p className={`section-header__desc ${light ? 'section-header__desc--light' : ''}`}>
                    {description}
                </p>
            )}
        </div>
    );
}
