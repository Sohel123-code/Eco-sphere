import OceanIntelligence from '../OceanIntelligence/OceanIntelligence';
import './Dashboard.css';

/**
 * Dashboard — now powered exclusively by the Ocean Intelligence Dashboard.
 * The coastal city selector is built into OceanIntelligence itself.
 */
export default function Dashboard() {
    return (
        <div className="dashboard">
            <OceanIntelligence
                latitude={18.9667}
                longitude={72.8333}
                cityName="Mumbai"
            />
        </div>
    );
}
