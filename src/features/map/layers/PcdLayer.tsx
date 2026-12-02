// src/layers/PcdLayer.tsx

import { useState, useEffect } from "react";
import toast from "react-hot-toast";
import { Circle, Popup } from "react-leaflet";
import { fetchPcds } from "../../../services/mapService";
import { disabilityColors } from "../../../constants/map";
import { type Pcd, type DadosFiltro } from "../../../types/map";

interface PcdLayerProps {
    dadosFiltro: DadosFiltro;
}

export default function PcdLayer({ dadosFiltro }: PcdLayerProps) {
    const [pcds, setPcds] = useState<Pcd[]>([]);

    useEffect(() => {
        async function loadPcds() {
            try {
                const data = await fetchPcds(dadosFiltro);
                setPcds(data);
            } catch (error) {
                setPcds([]);
                toast.error(error instanceof Error ? error.message : "Erro ao buscar pessoas.", { id: "pcd-error" });
            }
        }
        loadPcds();
    }, [dadosFiltro]);

    return (
        <>
            {pcds.map((pcd) => {
                const color = disabilityColors[pcd.disability_type] || disabilityColors.DEFAULT;

                return (
                    <Circle
                        key={pcd.pcd_id}
                        center={[pcd.residence.latitude, pcd.residence.longitude]}
                        radius={10}
                        pathOptions={{
                            fillColor: color,
                            color: '#000',
                            weight: 2,
                            opacity: 1,
                            fillOpacity: 1
                        }}
                    >
                        <Popup>
                            <strong>PCD Id:</strong> {pcd.pcd_id} <br />
                            <strong>Gênero:</strong> {pcd.gender} <br />
                            <strong>Idade:</strong> {pcd.age} <br />
                            <strong>Deficiência:</strong> {pcd.disability_type} <br />
                            <strong>Licença:</strong> {pcd.license_type} <br />
                        </Popup>
                    </Circle>
                );
            })}
        </>
    );
}