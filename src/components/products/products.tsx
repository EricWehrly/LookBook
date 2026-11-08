import type Look from "../looks/look";
import ProductModel, { isHttpUrl } from "./productModel";
import { getLookProducts, removeProductFromLook } from "./productStore";
import { useNavigate } from 'react-router-dom';
import React from "react";
import './products.css';

interface ProductsProps {
    look: Look;
    // Id of the heading, so the surrounding section can be labelled by it.
    headingId?: string;
}

function Products({ look, headingId }: ProductsProps) {
    const lookId = look.id;
    const [products, setProducts] = React.useState<ProductModel[]>(() => getLookProducts(lookId));
    const navigate = useNavigate();

    React.useEffect(() => {
        setProducts(getLookProducts(lookId));
    }, [lookId]);

    // The scanner page reads the look id from this query param to know where to save to and return to.
    const navigateToNewProduct = () => {
        navigate(`/product?look=${encodeURIComponent(lookId)}`);
    };

    const removeProduct = (product: ProductModel) => {
        if (!product.id) return;
        removeProductFromLook(lookId, product.id);
        setProducts(getLookProducts(lookId));
    };

    const productsElements = products.map(product =>
        <li key={product.id} className="product">
            {isHttpUrl(product.previewImageUrl)
                ? <img className="product-image" src={product.previewImageUrl} alt={product.name} />
                : <div className="product-image product-image-placeholder" aria-hidden="true" />}
            <div className="product-details">
                <div className="product-name">{product.name}</div>
                <div className="product-meta">
                    {product.type && <span className="product-type">{product.type}</span>}
                    {product.barcode && <span className="product-barcode">{product.barcode}</span>}
                    {isHttpUrl(product.src) &&
                        <a href={product.src} target="_blank" rel="noopener noreferrer">View product</a>}
                </div>
            </div>
            <button type="button" className="btn-quiet" onClick={() => removeProduct(product)} aria-label={`Remove ${product.name}`}>
                Remove
            </button>
        </li>
    );

    return (
        <div className="products">
            <div className="section-header">
                <h2 className="section-title" id={headingId}>Products</h2>
                <button type="button" onClick={navigateToNewProduct}>Add new product</button>
            </div>
            {products.length === 0
                ? <p className="empty">No products yet</p>
                : <ul className="product-list">{productsElements}</ul>}
        </div>
    );
}

export default Products;
