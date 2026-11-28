
import { useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import {
  OrbitControls,
  ContactShadows,
} from "@react-three/drei";

function Wheel({ position, side }) {
  return (
    <group position={position} rotation={[Math.PI / 2, 0, 0]}>
      <mesh castShadow>
        <cylinderGeometry args={[0.34, 0.34, 0.22, 40]} />
        <meshStandardMaterial color="#202b36" roughness={0.9} />
      </mesh>

      <mesh position={[0, side * 0.125, 0]} castShadow>
        <cylinderGeometry args={[0.22, 0.22, 0.035, 32]} />
        <meshStandardMaterial color="#b9c5ce" metalness={0.75} roughness={0.28} />
      </mesh>

      <mesh position={[0, side * 0.148, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.235, 0.028, 10, 32]} />
        <meshStandardMaterial color="#e2e8ec" metalness={0.85} roughness={0.22} />
      </mesh>

      <mesh position={[0, side * 0.15, 0]} castShadow>
        <cylinderGeometry args={[0.085, 0.085, 0.035, 24]} />
        <meshStandardMaterial color="#778895" metalness={0.8} roughness={0.25} />
      </mesh>

      {Array.from({ length: 5 }, (_, index) => {
        const angle = (index / 5) * Math.PI * 2;
        return (
          <mesh
            key={index}
            position={[
              Math.cos(angle) * 0.15,
              side * 0.153,
              Math.sin(angle) * 0.15,
            ]}
          >
            <cylinderGeometry args={[0.018, 0.018, 0.018, 12]} />
            <meshStandardMaterial color="#52616d" metalness={0.75} roughness={0.3} />
          </mesh>
        );
      })}
    </group>
  );
}

function EmergencyLights() {
  const redMaterial = useRef();
  const blueMaterial = useRef();

  useFrame(({ clock }) => {
    const time = clock.getElapsedTime();

    if (redMaterial.current) {
      redMaterial.current.emissiveIntensity =
        Math.sin(time * 8) > 0 ? 2.5 : 0.25;
    }

    if (blueMaterial.current) {
      blueMaterial.current.emissiveIntensity =
        Math.sin(time * 8) < 0 ? 2.5 : 0.25;
    }
  });

  return (
    <group position={[0.35, 1.08, 0]}>
      {/* Light bar base */}
      <mesh castShadow>
        <boxGeometry args={[0.65, 0.09, 0.28]} />
        <meshStandardMaterial color="#263747" metalness={0.4} roughness={0.4} />
      </mesh>

      {/* Red emergency light */}
      <mesh position={[0, 0.09, 0.09]}>
        <boxGeometry args={[0.27, 0.13, 0.12]} />
        <meshStandardMaterial
          ref={redMaterial}
          color="#ff3030"
          emissive="#ff1717"
          emissiveIntensity={2}
          roughness={0.2}
        />
      </mesh>

      {/* Blue emergency light */}
      <mesh position={[0, 0.09, -0.09]}>
        <boxGeometry args={[0.27, 0.13, 0.12]} />
        <meshStandardMaterial
          ref={blueMaterial}
          color="#287cff"
          emissive="#1768ff"
          emissiveIntensity={2}
          roughness={0.2}
        />
      </mesh>
    </group>
  );
}

function SideCross({ position, rotation = [0, 0, 0] }) {
  return (
    <group position={position} rotation={rotation}>
      <mesh>
        <boxGeometry args={[0.16, 0.53, 0.035]} />
        <meshStandardMaterial color="#e53f43" roughness={0.4} />
      </mesh>

      <mesh>
        <boxGeometry args={[0.53, 0.16, 0.035]} />
        <meshStandardMaterial color="#e53f43" roughness={0.4} />
      </mesh>
    </group>
  );
}

function SideDetails({ side }) {
  const z = side * 0.716;

  return (
    <group>
      {/* Rear medical compartment window */}
      <mesh position={[-0.65, 0.59, z]}>
        <boxGeometry args={[0.58, 0.43, 0.035]} />
        <meshStandardMaterial
          color="#91c8e7"
          metalness={0.2}
          roughness={0.18}
        />
      </mesh>

      {/* Rear window frame */}
      <mesh position={[-0.65, 0.59, side * 0.735]}>
        <boxGeometry args={[0.65, 0.50, 0.018]} />
        <meshStandardMaterial color="#dce6ec" />
      </mesh>

      {/* Driver cabin side window */}
      <mesh position={[1.15, 0.60, z]}>
        <boxGeometry args={[0.58, 0.43, 0.035]} />
        <meshStandardMaterial
          color="#8dc5e8"
          metalness={0.25}
          roughness={0.16}
        />
      </mesh>

      {/* Red medical stripe */}
      <mesh position={[-0.05, 0.02, side * 0.716]}>
        <boxGeometry args={[3.35, 0.14, 0.035]} />
        <meshStandardMaterial color="#dc4145" roughness={0.4} />
      </mesh>

      {/* Medical cross */}
      <SideCross
        position={[-0.95, 0.36, side * 0.75]}
      />

      {/* Sliding door seam */}
      <mesh position={[-0.05, 0.39, side * 0.718]}>
        <boxGeometry args={[0.018, 0.65, 0.012]} />
        <meshStandardMaterial color="#c6d0d8" />
      </mesh>

      {/* Door handle */}
      <mesh position={[0.22, 0.38, side * 0.742]}>
        <boxGeometry args={[0.17, 0.035, 0.025]} />
        <meshStandardMaterial color="#63798b" metalness={0.6} />
      </mesh>

      {/* Side mirror */}
      <group position={[1.58, 0.58, side * 0.78]}>
        <mesh>
          <boxGeometry args={[0.13, 0.12, 0.10]} />
          <meshStandardMaterial color="#263747" roughness={0.3} />
        </mesh>
        <mesh position={[0.02, 0, side * 0.055]}>
          <boxGeometry args={[0.10, 0.09, 0.025]} />
          <meshStandardMaterial color="#8fc3df" metalness={0.5} roughness={0.2} />
        </mesh>
      </group>

      {/* Lower body trim */}
      <mesh position={[-0.1, -0.22, side * 0.716]}>
        <boxGeometry args={[3.3, 0.045, 0.025]} />
        <meshStandardMaterial color="#d5dfe6" metalness={0.3} />
      </mesh>
    </group>
  );
}

function AmbulanceModel() {
  return (
    <group position={[0, 0.46, 0]}>
      {/* Main medical compartment */}
      <mesh position={[-0.35, 0.36, 0]} castShadow receiveShadow>
        <boxGeometry args={[2.95, 1.3, 1.4]} />
        <meshStandardMaterial color="#fbfcfd" roughness={0.42} />
      </mesh>

      {/* Driver cabin */}
      <mesh position={[1.24, 0.37, 0]} castShadow>
        <boxGeometry args={[1.38, 1.18, 1.4]} />
        <meshStandardMaterial color="#f7fafc" roughness={0.38} />
      </mesh>

      {/* Front windshield */}
      <mesh position={[1.94, 0.59, 0]}>
        <boxGeometry args={[0.025, 0.58, 1.04]} />
        <meshStandardMaterial
          color="#8fc4e4"
          metalness={0.25}
          roughness={0.16}
        />
      </mesh>

      {/* Front windshield divider */}
      <mesh position={[1.955, 0.59, 0]}>
        <boxGeometry args={[0.025, 0.58, 0.025]} />
        <meshStandardMaterial color="#e8eef2" />
      </mesh>

      {/* Front bonnet */}
      <mesh position={[1.83, -0.03, 0]} castShadow>
        <boxGeometry args={[0.48, 0.22, 1.32]} />
        <meshStandardMaterial color="#ffffff" roughness={0.35} />
      </mesh>

      {/* Front bumper */}
      <mesh position={[2.0, -0.27, 0]} castShadow>
        <boxGeometry args={[0.16, 0.16, 1.48]} />
        <meshStandardMaterial color="#dce4e9" metalness={0.4} roughness={0.35} />
      </mesh>

      {/* Front grille */}
      <mesh position={[2.09, -0.12, 0]}>
        <boxGeometry args={[0.025, 0.16, 0.48]} />
        <meshStandardMaterial color="#34485a" metalness={0.55} roughness={0.4} />
      </mesh>

      {/* Grille horizontal lines */}
      {[-0.045, 0, 0.045].map((y) => (
        <mesh key={y} position={[2.108, -0.12 + y, 0]}>
          <boxGeometry args={[0.018, 0.012, 0.40]} />
          <meshStandardMaterial color="#aebbc5" metalness={0.5} />
        </mesh>
      ))}

      {/* Headlights */}
      {[-0.48, 0.48].map((z) => (
        <mesh key={z} position={[2.105, -0.03, z]}>
          <boxGeometry args={[0.045, 0.18, 0.25]} />
          <meshStandardMaterial
            color="#fff2b7"
            emissive="#ffe29a"
            emissiveIntensity={0.7}
          />
        </mesh>
      ))}

      {/* Front indicator lights */}
      {[-0.63, 0.63].map((z) => (
        <mesh key={z} position={[2.105, -0.23, z]}>
          <boxGeometry args={[0.035, 0.07, 0.13]} />
          <meshStandardMaterial
            color="#ff9a39"
            emissive="#e77716"
            emissiveIntensity={0.6}
          />
        </mesh>
      ))}

      {/* Roof */}
      <mesh position={[-0.05, 1.04, 0]} castShadow>
        <boxGeometry args={[2.55, 0.10, 1.34]} />
        <meshStandardMaterial color="#ffffff" roughness={0.4} />
      </mesh>

      {/* Roof emergency light bar */}
      <EmergencyLights />

      {/* Rear doors */}
      <mesh position={[-1.84, 0.38, 0]}>
        <boxGeometry args={[0.025, 0.98, 1.08]} />
        <meshStandardMaterial color="#f2f5f7" />
      </mesh>

      {/* Rear door divider */}
      <mesh position={[-1.86, 0.38, 0]}>
        <boxGeometry args={[0.03, 0.92, 0.025]} />
        <meshStandardMaterial color="#c9d4dc" />
      </mesh>

      {/* Rear medical cross */}
      <mesh position={[-1.88, 0.42, 0]}>
        <boxGeometry args={[0.035, 0.48, 0.14]} />
        <meshStandardMaterial color="#df4246" />
      </mesh>
      <mesh position={[-1.88, 0.42, 0]}>
        <boxGeometry args={[0.035, 0.14, 0.48]} />
        <meshStandardMaterial color="#df4246" />
      </mesh>

      {/* Side details */}
      <SideDetails side={1} />
      <SideDetails side={-1} />

      {/* Wheels */}
      <Wheel position={[-1.12, -0.46, 0.72]} side={1} />
      <Wheel position={[1.23, -0.46, 0.72]} side={1} />
      <Wheel position={[-1.12, -0.46, -0.72]} side={-1} />
      <Wheel position={[1.23, -0.46, -0.72]} side={-1} />

      {/* Rear red lights */}
      {[-0.49, 0.49].map((z) => (
        <mesh key={z} position={[-1.88, -0.05, z]}>
          <boxGeometry args={[0.04, 0.16, 0.19]} />
          <meshStandardMaterial
            color="#e94343"
            emissive="#a51d1d"
            emissiveIntensity={0.4}
          />
        </mesh>
      ))}

      {/* Side identification */}
      <mesh position={[-0.25, -0.12, 0.74]}>
        <boxGeometry args={[0.9, 0.035, 0.015]} />
        <meshStandardMaterial color="#64798a" />
      </mesh>
    </group>
  );
}

export function HospitalEnvironment() {
  return (
    <group>
      {/* Outdoor ground */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, -0.08, 0]}
        receiveShadow
      >
        <planeGeometry args={[40, 40]} />
        <meshStandardMaterial color="#dce4e2" roughness={0.95} />
      </mesh>

      {/* Hospital building */}
      <group position={[0, 0, -8]}>
        <mesh position={[0, 2.7, 0]} castShadow receiveShadow>
          <boxGeometry args={[14, 5.4, 1.1]} />
          <meshStandardMaterial color="#edf3f5" roughness={0.8} />
        </mesh>

        {/* Hospital upper facade */}
        <mesh position={[0, 4.45, 0.58]}>
          <boxGeometry args={[13.9, 1.65, 0.08]} />
          <meshStandardMaterial color="#d8e9ed" />
        </mesh>

        {/* Glass windows */}
        {[-5.3, -3.2, -1.1, 1.1, 3.2, 5.3].map((x) => (
          <mesh key={x} position={[x, 3.7, 0.66]}>
            <boxGeometry args={[1.45, 1.15, 0.07]} />
            <meshStandardMaterial
              color="#83b9d0"
              metalness={0.35}
              roughness={0.18}
            />
          </mesh>
        ))}

        {/* Entrance glass doors */}
        <mesh position={[0, 1.25, 0.59]}>
          <boxGeometry args={[2.4, 2.45, 0.08]} />
          <meshStandardMaterial
            color="#78b5ce"
            metalness={0.3}
            roughness={0.16}
            transparent
            opacity={0.85}
          />
        </mesh>

        {/* Entrance door divider */}
        <mesh position={[0, 1.25, 0.65]}>
          <boxGeometry args={[0.035, 2.3, 0.025]} />
          <meshStandardMaterial color="#e9f4f6" />
        </mesh>

        {/* Entrance canopy */}
        <mesh position={[0, 2.65, 1.05]} castShadow>
          <boxGeometry args={[4.5, 0.18, 1.5]} />
          <meshStandardMaterial color="#ffffff" />
        </mesh>

        {/* Emergency signboard */}
        <mesh position={[0, 4.95, 0.68]}>
          <boxGeometry args={[4.8, 0.65, 0.16]} />
          <meshStandardMaterial color="#d83f47" />
        </mesh>

        {/* White medical cross */}
        <mesh position={[0, 4.95, 0.78]}>
          <boxGeometry args={[0.19, 0.48, 0.035]} />
          <meshStandardMaterial color="#ffffff" />
        </mesh>

        <mesh position={[0, 4.95, 0.80]}>
          <boxGeometry args={[0.48, 0.17, 0.035]} />
          <meshStandardMaterial color="#ffffff" />
        </mesh>

        {/* Building side pillars */}
        {[-6.6, 6.6].map((x) => (
          <mesh key={x} position={[x, 1.4, 0.7]} castShadow>
            <boxGeometry args={[0.35, 2.8, 0.45]} />
            <meshStandardMaterial color="#ffffff" />
          </mesh>
        ))}
      </group>

      {/* Ambulance parking bay */}
      <mesh
        position={[0, -0.045, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
      >
        <planeGeometry args={[6.5, 5.5]} />
        <meshStandardMaterial color="#bfcacb" roughness={0.95} />
      </mesh>

      {/* Parking bay boundary lines */}
      {[-3.2, 3.2].map((x) => (
        <mesh
          key={x}
          position={[x, -0.035, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
        >
          <planeGeometry args={[0.07, 5.5]} />
          <meshStandardMaterial color="#ffffff" />
        </mesh>
      ))}

      {/* Driveway */}
      <mesh
        position={[0, -0.06, 4.7]}
        rotation={[-Math.PI / 2, 0, 0]}
      >
        <planeGeometry args={[22, 5.5]} />
        <meshStandardMaterial color="#626e76" roughness={0.95} />
      </mesh>

      {/* Road divider markings */}
      {[-7, -3, 1, 5, 9].map((x) => (
        <mesh
          key={x}
          position={[x, -0.035, 4.7]}
          rotation={[-Math.PI / 2, 0, 0]}
        >
          <planeGeometry args={[1.8, 0.09]} />
          <meshStandardMaterial color="#ffffff" />
        </mesh>
      ))}

      {/* Roadside pavement */}
      <mesh
        position={[0, -0.055, 8]}
        rotation={[-Math.PI / 2, 0, 0]}
      >
        <planeGeometry args={[22, 1.2]} />
        <meshStandardMaterial color="#c6d0d0" />
      </mesh>

      {/* Landscape patches */}
      {[-7.5, 7.5].map((x) => (
        <mesh
          key={x}
          position={[x, -0.035, -3.5]}
          rotation={[-Math.PI / 2, 0, 0]}
        >
          <planeGeometry args={[3, 7]} />
          <meshStandardMaterial color="#b6d2b5" />
        </mesh>
      ))}

      {/* Outdoor trees */}
      {[-8, 8].map((x) => (
        <group key={x} position={[x, 0, -3.5]}>
          <mesh position={[0, 0.85, 0]} castShadow>
            <cylinderGeometry args={[0.13, 0.19, 1.7, 12]} />
            <meshStandardMaterial color="#80634e" />
          </mesh>

          <mesh position={[0, 2.05, 0]} castShadow>
            <sphereGeometry args={[0.95, 20, 20]} />
            <meshStandardMaterial color="#669d78" roughness={0.9} />
          </mesh>
        </group>
      ))}

      {/* Hospital outdoor lights */}
      {[-5.5, 5.5].map((x) => (
        <group key={x} position={[x, 0, -2]}>
          <mesh position={[0, 1.9, 0]}>
            <cylinderGeometry args={[0.045, 0.065, 3.8, 12]} />
            <meshStandardMaterial color="#687c89" metalness={0.6} />
          </mesh>

          <mesh position={[0, 3.85, 0]}>
            <boxGeometry args={[0.42, 0.12, 0.3]} />
            <meshStandardMaterial
              color="#fff8d9"
              emissive="#fff1bd"
              emissiveIntensity={0.6}
            />
          </mesh>
        </group>
      ))}
    </group>
  );
}

export default function Ambulance3D() {
  return (
    <div className="ambulance-3d-viewer">
      <Canvas
        camera={{
        position: [6.5, 4.2, 7.5],
        fov: 44,
        }}
        
        shadows
        dpr={[1, 1.5]}
        gl={{ antialias: true, alpha: true }}
      >
        <fog attach="fog" args={["#dce9ed", 18, 35]} />
        <ambientLight intensity={1.25} />

        <hemisphereLight
          skyColor="#ffffff"
          groundColor="#dce6ed"
          intensity={0.8}
        />

        <directionalLight
          position={[5, 8, 6]}
          intensity={2.1}
          castShadow
          shadow-mapSize-width={1024}
          shadow-mapSize-height={1024}
        />

        <directionalLight
          position={[-4, 3, -5]}
          intensity={0.7}
          color="#d8e9ff"
        />

        
        <AmbulanceModel />

        <ContactShadows
          position={[0, -0.34, 0]}
          opacity={0.35}
          scale={7}
          blur={2.5}
          far={3}
        />

        <OrbitControls
          target={[0, 1.5, 0]}
          enablePan={false}
          enableDamping
          dampingFactor={0.06}
          minDistance={4.5}
          maxDistance={9}
          minPolarAngle={0.65}
          maxPolarAngle={Math.PI / 2.05}
        />
      </Canvas>
    </div>
  );
}
