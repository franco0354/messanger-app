import { getDatabase, ref, onValue, remove } from "firebase/database";
import { useEffect, useState } from "react";
import "./firebasesdk";

export default function Page() {
    const [data, setData] = useState<Data[]>([]);
    const [search, setSearch] = useState("");
    const db = getDatabase();
    interface Data {
        id: string;
        name: string;
    }

    //* Get data from firebase
    const getData = () => {
        const starCountRef = ref(db, 'users/franco2004');
        onValue(starCountRef, (snapshot) => {
            if (snapshot.exists()) {
                const data = snapshot.val();
                const dataArray = Object.keys(data).map((key: any) => ({ id: key, name: data[key].username }));
                setData(dataArray);
                console.log(dataArray);
            } else {
                console.log("No data found");
                setData([]);
            }
        });
    }
    //* Use effect to get data from firebase
    useEffect(() => {
        getData();
    }, []);

    //* Delete data from firebase
    const deleteData = (id: string) => {
        const db = getDatabase();
        const starCountRef = ref(db, 'users/franco2004' + id);
        remove(starCountRef);

    }

    //* filter data by search input
    const Search = data.filter((item: Data) => item.name.toLowerCase().includes(search.toLowerCase()));



    return (
        <div>
            <input type="text" value={search} placeholder="Search" onChange={(e) => setSearch(e.target.value)} />
            {Search.map((item: Data) => (
                <div key={item.id}>
                    <h1>{item.name}</h1>
                    <button onClick={() => deleteData(item.id)}>Delete</button>
                </div>
            ))}
        </div>
    );
}
