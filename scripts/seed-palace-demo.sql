\set ON_ERROR_STOP on
BEGIN;
SET LOCAL search_path TO palace, public;
SELECT pg_advisory_xact_lock(hashtext('palace-demo-v1'));

CREATE TEMP TABLE palace_demo_session (unused integer);
CREATE FUNCTION pg_temp.demo_tax_totals(total numeric, tax numeric, same_state boolean) RETURNS jsonb
LANGUAGE sql AS $$
  SELECT jsonb_build_object('taxableValue',round(total-tax,2)::text,'total',round(total,2)::text,
    'cgst',CASE WHEN same_state THEN round(tax/2,2)::text ELSE '0.00' END,
    'sgst',CASE WHEN same_state THEN round(tax-round(tax/2,2),2)::text ELSE '0.00' END,
    'igst',CASE WHEN same_state THEN round(tax,2)::text ELSE '0.00' END)
$$;
CREATE FUNCTION pg_temp.demo_tax_line(label text, sku text, total numeric, tax numeric, same_state boolean) RETURNS jsonb
LANGUAGE sql AS $$
  SELECT pg_temp.demo_tax_totals(total,tax,same_state) ||
    jsonb_build_object('description',label,'sku',sku,'hsn','7113','quantity',1,'unitPrice',total::text,'huids','[]'::jsonb)
$$;

-- Keep one deterministic fixture batch. The transaction preserves existing records on failure.
DO $seed$
DECLARE
    staff_email text;
    i integer;
    j integer;
    k integer;
    slot integer;
    n integer;
    cities text[] := ARRAY['Chennai','Coimbatore','Madurai','Bengaluru','Kochi','Hyderabad','Tiruchirappalli','Salem','Mysuru','Thiruvananthapuram'];
    states text[] := ARRAY['Tamil Nadu','Tamil Nadu','Tamil Nadu','Karnataka','Kerala','Telangana','Tamil Nadu','Tamil Nadu','Karnataka','Kerala'];
    pins integer[] := ARRAY[600100,641001,625001,560001,682001,500001,620001,636001,570001,695001];
    first_names text[] := ARRAY['Ananya','Arjun','Divya','Kavya','Meera','Naveen','Priya','Rahul','Sahana','Vikram','Aparna','Karthik'];
    last_names text[] := ARRAY['Raman','Menon','Iyer','Rao','Krishnan'];
    vendor_names text[] := ARRAY['Lotus Gold Works','Meridian Jewellery Supply','Harbour Craft Studio','Southern Metalworks','Sandalwood Ornaments'];
    designs text[] := ARRAY['Classic Gold Band','Vintage Cluster Ring','Garnet Round Band','Teal Stone Ring','Enamel Link Necklace','Beaded Collar Necklace','Heritage Bangle','Woven Bangle','Coin Pendant','Opal Drop Pendant','Disc Drop Earrings','Kyanite Drop Earrings'];
    categories text[] := ARRAY['rings','rings','rings','rings','necklaces','necklaces','bangles','bangles','pendants','pendants','earrings','earrings'];
    photos text[] := ARRAY['ring-classic-solitaire.webp','ring-vintage-diamond.webp','ring-garnet-band.webp','ring-teal-kite.webp','necklace-enamel-link.webp','necklace-bead-collar.webp','bangle-heritage.webp','bangle-woven.webp','pendant-bee-coin.webp','pendant-opal-long.webp','earrings-disc-drops.webp','earrings-kyanite-drops.webp'];
    finishes text[] := ARRAY['Everyday','Heritage','Studio','Signature','Celebration'];
    return_reasons text[] := ARRAY['wrong_size','not_as_described','damaged','changed_mind'];
    vendor_ids uuid[] := ARRAY[]::uuid[];
    customer_ids uuid[] := ARRAY[]::uuid[];
    address_ids uuid[] := ARRAY[]::uuid[];
    address_data jsonb[] := ARRAY[]::jsonb[];
    slugs text[] := ARRAY[]::text[];
    slug text;
    title text;
    photo text;
    metal text;
    sku_key text;
    size_label text;
    purity text;
    pin_code text;
    mobile text;
    customer_name text;
    full_address jsonb;
    placed timestamptz;
    changed timestamptz;
    shipped timestamptz;
    delivered timestamptz;
    returned timestamptz;
    order_state text;
    shipping_state text;
    pay_state text;
    pay_method text;
    return_state text;
    refund_state text;
    item_price numeric(14,2);
    fee numeric(14,2);
    order_total numeric(14,2);
    item_tax numeric(14,2);
    fee_tax numeric(14,2);
    qty integer;
    stock_now integer;
    vendor_key uuid;
    customer_key uuid;
    address_key uuid;
    quote_key uuid;
    order_key uuid;
    payment_key uuid;
    receipt_key uuid;
    shipment_key uuid;
    invoice_key uuid;
    return_key uuid;
    refund_key uuid;
    payment_ref text;
    receipt_ref text;
    order_number text;
    invoice_number text;
    item_line jsonb;
    invoice_data jsonb;
    same_state boolean;
BEGIN
    IF EXISTS (SELECT 1 FROM product p WHERE p.slug = 'palace-demo-v1-001') THEN
        RAISE NOTICE 'Palace demo v1 already loaded; leaving it unchanged.';
        RETURN;
    END IF;
    SELECT s.email INTO staff_email FROM staff s JOIN staff_role r ON r.id=s.role_id
        WHERE s.active AND r.is_admin ORDER BY s.created_at LIMIT 1;
    IF staff_email IS NULL THEN
        RAISE EXCEPTION 'Start the Palace API to apply Flyway and bootstrap an Admin before loading the demo.';
    END IF;

    FOR i IN 1..50 LOOP
        k := 1 + (i-1)%10;
        INSERT INTO vendor (name,contact_person,email,city,notes,active,created_by,updated_by,created_at,updated_at)
        VALUES (vendor_names[1+(i-1)/10] || ' ' || cities[k] || ' (Demo)',
            first_names[1+(i-1)%12] || ' ' || last_names[1+(i-1)%5],
            'palace-demo-vendor-' || i || '@example.test',cities[k],'Synthetic supplier for local catalogue review.',
            i<46,staff_email,staff_email,now()-interval '100 days',now()-interval '75 days')
        RETURNING id INTO vendor_key;
        vendor_ids := array_append(vendor_ids,vendor_key);
        INSERT INTO vendor_event (vendor_id,type,snapshot,staff_email,created_at)
        SELECT id,'created',to_jsonb(v),staff_email,v.created_at FROM vendor v WHERE id=vendor_key;
        IF i>=46 THEN
            INSERT INTO vendor_event (vendor_id,type,snapshot,staff_email,created_at)
            SELECT id,'deactivated',to_jsonb(v),staff_email,v.updated_at FROM vendor v WHERE id=vendor_key;
        END IF;
    END LOOP;

    FOR i IN 1..60 LOOP
        k := 1+(i-1)%10;
        pin_code := (pins[k]+(i-1)/10)::text;
        fee := CASE WHEN k%4=0 THEN 0 WHEN k%3=0 THEN 200 ELSE 150 END;
        INSERT INTO delivery_pin (pin,fee,active,updated_by) VALUES (pin_code,fee,i<=54,staff_email)
        ON CONFLICT DO NOTHING;
        IF FOUND THEN
            INSERT INTO delivery_pin_event (pin,event_type,fee,active,reason,staff_email)
            VALUES (pin_code,'created',fee,i<=54,'Synthetic delivery coverage for local review.',staff_email);
        END IF;
        mobile := '+9100000' || lpad(i::text,5,'0');
        customer_name := first_names[1+(i-1)%12] || ' ' || last_names[1+(i-1)/12];
        customer_key := gen_random_uuid();
        address_key := gen_random_uuid();
        INSERT INTO customer (id,mobile,full_name,email,created_at)
        VALUES (customer_key,mobile,customer_name,'palace-demo-shopper-'||i||'@example.test',now()-make_interval(days=>90+i%30));
        INSERT INTO customer_address (id,customer_id,full_name,mobile,line1,line2,city,state,pin,is_default,address_type)
        VALUES (address_key,customer_key,customer_name,mobile,'Flat '|| i ||', 8 Sample Residency',
            'Demo Avenue',cities[k],states[k],pin_code,true,CASE WHEN i%6=0 THEN 'work' ELSE 'home' END);
        full_address := jsonb_build_object('id',address_key,'fullName',customer_name,'mobile',mobile,'line1','Flat '||i||', 8 Sample Residency',
            'line2','Demo Avenue','city',cities[k],'state',states[k],'pin',pin_code,'isDefault',true,'addressType',CASE WHEN i%6=0 THEN 'work' ELSE 'home' END);
        customer_ids := array_append(customer_ids,customer_key);
        address_ids := array_append(address_ids,address_key);
        address_data := array_append(address_data,full_address);
        INSERT INTO customer_link (customer_id,status,attempts,checked_at,next_check_at)
        VALUES (customer_key,CASE WHEN i%12=0 THEN 'ineligible' WHEN i%13=0 THEN 'retry_pending' ELSE 'no_match' END,1,now()-interval '3 days',now()+interval '30 days');
        INSERT INTO customer_link_event (customer_id,status,detail,occurred_at)
        SELECT customer_id,status,'Synthetic customer-link history; no external account.',checked_at
        FROM customer_link WHERE customer_id=customer_key;

        k := 1+(i-1)%12;
        slug := 'palace-demo-v1-'||lpad(i::text,3,'0');
        slugs := array_append(slugs,slug);
        title := finishes[1+(i-1)/12] || ' ' || designs[k];
        photo := '/images/storefront/'||photos[k];
        metal := 'gold';
        purity := CASE WHEN k%3=0 THEN '18K (750)' ELSE '22K (916)' END;
        INSERT INTO product VALUES (slug,categories[k],CASE WHEN i>56 THEN 'archived' WHEN i>50 THEN 'draft' ELSE 'published' END,1,
            jsonb_build_object('name',title,'description','A jewellery design with a polished finish. Synthetic catalogue entry for local review.',
                'metal',metal,'media',jsonb_build_array(jsonb_build_object('url',photo,'alt',title))));
        INSERT INTO catalog_activity (record_slug,actor,reason,resulting,occurred_at)
        SELECT p.slug,staff_email,'Created for local demo catalogue',to_jsonb(p),now()-interval '80 days' FROM product p WHERE p.slug=slugs[i];
        vendor_key := vendor_ids[1+(i-1)%45];
        INSERT INTO stock_receipt (vendor_id,supplier_reference,received_on,notes,created_by,created_at)
        VALUES (vendor_key,'PAL-DEMO-V1-'||lpad(i::text,3,'0'),(now()-interval '70 days')::date,'Initial demo stock delivery.',staff_email,now()-interval '70 days')
        RETURNING id,reference INTO receipt_key,receipt_ref;
        FOR j IN 1..2 LOOP
            sku_key := 'PAL-DEMO-'||lpad(i::text,3,'0')||'-'||j;
            size_label := CASE categories[k] WHEN 'rings' THEN CASE j WHEN 1 THEN '12' ELSE '14' END
                WHEN 'bangles' THEN CASE j WHEN 1 THEN '2.4' ELSE '2.6' END
                WHEN 'necklaces' THEN CASE j WHEN 1 THEN '16 in' ELSE '18 in' END
                ELSE CASE j WHEN 1 THEN 'Small' ELSE 'Medium' END END;
            item_price := 9500 + k*875 + i*167 + j*1025;
            qty := CASE WHEN i<=40 THEN 12+i%7 WHEN i%4=0 THEN 1 ELSE 5+i%5 END;
            INSERT INTO variant VALUES (sku_key,slug,j-1,qty,item_price,
                jsonb_build_object('size',size_label,'purity',purity,'weight',round(1.2+k*.31+j*.22,3)::text));
            INSERT INTO stock_receipt_line VALUES (receipt_key,sku_key,qty,round(item_price*.82,2));
            INSERT INTO stock_movement (sku,change,stock_after,kind,reference,reason,actor,created_at)
            VALUES (sku_key,qty,qty,'receipt',receipt_ref,'Initial demo receipt',staff_email,now()-interval '70 days');
            IF i BETWEEN 41 AND 50 AND j=2 AND i%2=0 THEN
                UPDATE variant SET stock=0 WHERE sku=sku_key;
                INSERT INTO stock_movement (sku,change,stock_after,kind,reason,actor,created_at)
                VALUES (sku_key,-qty,0,'adjustment','Stock count correction in demo',staff_email,now()-interval '3 days');
            END IF;
        END LOOP;
    END LOOP;
    FOR i IN 1..8 LOOP
        INSERT INTO collection (slug,name,image,image_alt,active)
        VALUES ('palace-demo-v1-collection-'||i,(ARRAY['Everyday Gold','Wedding Edit','Workwear Jewellery','Celebration Gifts','Modern Classics','Festive Favourites','Traditional Details','Seasonal Preview'])[i],
            '/images/storefront/'||photos[i],'Jewellery collection preview',i<8);
        INSERT INTO collection_product
        SELECT 'palace-demo-v1-collection-'||i,slugs[1+(i*5+pos-1)%50],pos FROM generate_series(1,8) AS pos;
    END LOOP;

    FOR i IN 1..60 LOOP
        INSERT INTO wishlist_item (customer_id,product_slug,added_at)
        VALUES (customer_ids[i],slugs[1+(i*3)%50],now()-make_interval(days=>i%15));
        INSERT INTO bag (id,customer_id,updated_at) VALUES (gen_random_uuid(),customer_ids[i],now()-make_interval(hours=>i%23)) RETURNING id INTO quote_key;
        INSERT INTO bag_line (bag_id,sku,quantity,added_unit_price)
        SELECT quote_key,v.sku,1,v.price FROM variant v WHERE v.product_slug=slugs[1+(i*7)%50] AND v.position=0;
    END LOOP;

    FOR i IN 1..150 LOOP
        k := 1+(i-1)%54;
        customer_key := customer_ids[k];
        address_key := address_ids[k];
        full_address := address_data[k];
        pin_code := full_address->>'pin';
        SELECT d.fee INTO fee FROM delivery_pin d WHERE d.pin=pin_code;
        sku_key := 'PAL-DEMO-'||lpad((1+(i*3)%40)::text,3,'0')||'-'||(1+(i/4)%2);
        SELECT v.price,v.product_slug,v.details->>'size',p.details->>'name',p.details->'media'->0->>'url'
        INTO item_price,slug,size_label,title,photo FROM variant v JOIN product p ON p.slug=v.product_slug WHERE v.sku=sku_key;
        order_total := item_price+fee;
        item_tax := item_price-round(item_price/1.03,2);
        fee_tax := fee-round(fee/1.03,2);
        slot := (i-76)%15;
        order_state := CASE WHEN i<=75 OR slot IN (0,1,2,3,4,5,6,7) THEN 'paid' WHEN slot=8 THEN 'payment_under_review'
            WHEN slot=9 THEN 'payment_rejected' WHEN slot=10 THEN 'payment_failed' WHEN slot=11 THEN 'expired'
            WHEN slot IN (12,13) THEN 'pending_payment' ELSE 'cancelled' END;
        shipping_state := CASE WHEN i<=75 THEN 'delivered' WHEN slot=1 THEN 'packing' WHEN slot=2 THEN 'packed' WHEN slot=3 THEN 'dispatched'
            WHEN slot=4 THEN 'in_transit' WHEN slot=5 THEN 'out_for_delivery' WHEN slot=6 THEN 'delivery_failed' WHEN slot=7 THEN 'returned_to_palace' END;
        placed := CASE WHEN order_state IN ('pending_payment','payment_failed') THEN now()-interval '2 minutes'
            WHEN i<=60 THEN now()-make_interval(days=>6+i%2,hours=>i%17)
            WHEN i<=75 THEN now()-make_interval(days=>10+i%19,hours=>i%17)
            WHEN shipping_state IN ('dispatched','in_transit','out_for_delivery','delivery_failed','returned_to_palace')
                THEN now()-make_interval(days=>2+i%7,hours=>i%17)
            ELSE now()-make_interval(hours=>1+i%96) END;
        shipped := CASE WHEN shipping_state IN ('dispatched','in_transit','out_for_delivery','delivery_failed','returned_to_palace','delivered') THEN placed+interval '1 day' END;
        delivered := CASE WHEN shipping_state='delivered' THEN shipped+interval '1 day' END;
        changed := coalesce(delivered,shipped+interval '2 hours',placed+interval '10 minutes');
        IF order_state IN ('pending_payment','payment_failed') THEN changed:=now(); END IF;
        quote_key:=gen_random_uuid();
        INSERT INTO checkout_quote (id,customer_id,version,address_id,pin,item_total,delivery_fee,tax_total,amount_payable,prices_include_tax,fingerprint,created_at,expires_at)
        VALUES (quote_key,customer_key,1+(i-1)/54,address_key,pin_code,item_price,fee,item_tax+fee_tax,order_total,true,'demo-v1-'||i,placed-interval '1 minute',placed+interval '14 minutes');
        INSERT INTO checkout_quote_line VALUES (quote_key,0,sku_key,slug,title,size_label,item_price,1,item_price);
        INSERT INTO customer_order (customer_id,quote_id,status,item_total,delivery_fee,tax_total,amount_payable,prices_include_tax,shipping_address,billing_address,
            reserved_until,stock_released_at,placed_at,updated_at,released_at,released_by,fulfilment_status,packed_at,packed_by,delivered_at,customer_update_at,cancelled_at,cancelled_by,cancel_reason)
        VALUES (customer_key,quote_key,order_state,item_price,fee,item_tax+fee_tax,order_total,true,full_address,full_address,
            CASE WHEN order_state IN ('pending_payment','payment_failed') THEN placed+interval '15 minutes' END,
            CASE WHEN order_state IN ('expired','cancelled','payment_rejected') THEN changed END,placed,changed,
            CASE WHEN shipping_state IS NOT NULL THEN placed+interval '20 minutes' END,CASE WHEN shipping_state IS NOT NULL THEN staff_email END,shipping_state,
            CASE WHEN shipping_state IS NOT NULL AND shipping_state<>'packing' THEN placed+interval '40 minutes' END,
            CASE WHEN shipping_state IS NOT NULL AND shipping_state<>'packing' THEN staff_email END,delivered,changed,
            CASE WHEN order_state='cancelled' THEN changed END,CASE WHEN order_state='cancelled' THEN 'customer' END,
            CASE WHEN order_state='cancelled' THEN 'Customer changed their mind' END)
        RETURNING id,number INTO order_key,order_number;
        INSERT INTO customer_order_line (order_id,position,sku,product_slug,product_name,variant_label,image,unit_price,quantity,line_total)
        VALUES (order_key,0,sku_key,slug,title,size_label,photo,item_price,1,item_price);
        INSERT INTO customer_order_event (order_id,type,detail,actor,created_at) VALUES (order_key,'placed','Order placed and stock held.','customer',placed);
        UPDATE variant SET stock=stock-1 WHERE sku=sku_key RETURNING stock INTO stock_now;
        INSERT INTO stock_movement (sku,change,stock_after,kind,reference,reason,actor,created_at)
        VALUES (sku_key,-1,stock_now,'reserve',order_number,'Stock reserved at checkout','customer',placed);
        IF order_state IN ('expired','cancelled','payment_rejected') THEN
            UPDATE variant SET stock=stock+1 WHERE sku=sku_key RETURNING stock INTO stock_now;
            INSERT INTO stock_movement (sku,change,stock_after,kind,reference,reason,actor,created_at)
            VALUES (sku_key,1,stock_now,'release',order_number,'Reservation released','system',changed);
        END IF;

        payment_key:=NULL; payment_ref:=NULL;
        IF order_state IN ('paid','payment_under_review','payment_rejected','payment_failed') OR (order_state='expired' AND i%2=0) THEN
            pay_method:=CASE WHEN order_state IN ('payment_under_review','payment_rejected') OR i%5=0 THEN 'manual'
                WHEN i%3=0 THEN 'upi' WHEN i%3=1 THEN 'card' ELSE 'netbanking' END;
            IF order_state='expired' THEN pay_method:='upi'; END IF;
            pay_state:=CASE WHEN order_state IN ('paid','expired') THEN 'succeeded' WHEN order_state='payment_under_review' THEN 'pending' ELSE 'failed' END;
            INSERT INTO payment (order_id,method,status,amount,provider,provider_reference,idempotency_key,instrument,failure_reason,needs_refund,created_at,updated_at,settled_at)
            VALUES (order_key,pay_method,pay_state,order_total,CASE WHEN pay_method='manual' THEN 'manual' ELSE 'test_gateway' END,'DEMO-TRANSFER-'||i,'seed-v1-'||i,
                CASE pay_method WHEN 'card' THEN 'Visa •••• 1111' WHEN 'upi' THEN 'UPI QR' WHEN 'manual' THEN 'Bank transfer' ELSE 'Net banking' END,
                CASE WHEN pay_state='failed' THEN 'Payment could not be confirmed' END,order_state='expired',placed+interval '1 minute',changed,
                CASE WHEN pay_state<>'pending' THEN least(now(),placed+interval '3 minutes') END)
            RETURNING id,reference INTO payment_key,payment_ref;
            INSERT INTO payment_event (payment_id,type,detail,created_at) VALUES (payment_key,'started','Payment initiated',placed+interval '1 minute');
            IF pay_state<>'pending' THEN
                INSERT INTO payment_event (payment_id,type,detail,created_at)
                VALUES (payment_key,pay_state,'Demo payment result',least(now(),placed+interval '3 minutes'));
            END IF;
            IF pay_method='manual' THEN
                INSERT INTO manual_payment (payment_id,utr,paid_on,amount_entered,submitted_at,decision,decided_by,decided_at,decision_reason,amount_received)
                VALUES (payment_key,'DEMOUTR'||lpad(i::text,8,'0'),placed::date,order_total,placed+interval '1 minute',
                    CASE pay_state WHEN 'succeeded' THEN 'approved' WHEN 'failed' THEN 'rejected' END,CASE WHEN pay_state<>'pending' THEN staff_email END,
                    CASE WHEN pay_state<>'pending' THEN least(now(),placed+interval '3 minutes') END,CASE WHEN pay_state='failed' THEN 'Transfer reference could not be matched' END,
                    CASE WHEN pay_state='succeeded' THEN order_total END);
            END IF;
        END IF;
        IF order_state<>'pending_payment' THEN
            INSERT INTO customer_order_event (order_id,type,detail,actor,created_at)
            VALUES (order_key,CASE order_state WHEN 'paid' THEN 'payment_confirmed' WHEN 'payment_under_review' THEN 'payment_submitted' ELSE order_state END,
                coalesce(payment_ref,'Order updated'),'system',least(changed,placed+interval '3 minutes'));
        END IF;
        IF shipping_state IS NOT NULL THEN
            INSERT INTO customer_order_event (order_id,type,detail,actor,created_at)
            VALUES (order_key,'released_for_packing','Order released to fulfilment.',staff_email,placed+interval '20 minutes');
            IF shipping_state<>'packing' THEN
                INSERT INTO customer_order_event (order_id,type,detail,actor,created_at)
                VALUES (order_key,'packed','Items checked and packed.',staff_email,placed+interval '40 minutes');
            END IF;
        END IF;

        IF shipped IS NOT NULL THEN
            INSERT INTO shipment (order_id,carrier,tracking_number,expected_by,dispatched_at,dispatched_by)
            VALUES (order_key,(ARRAY['Harbour Test Logistics','Meridian Test Express','Palace Test Courier'])[1+i%3],'PAL-DEMO-AWB-'||lpad(i::text,6,'0'),
                shipped::date+3,shipped,staff_email) RETURNING id INTO shipment_key;
            INSERT INTO shipment_event (shipment_id,status,customer_detail,actor,created_at)
            VALUES (shipment_key,'dispatched','Parcel handed to courier.',staff_email,shipped);
            INSERT INTO customer_order_event (order_id,type,detail,actor,created_at)
            VALUES (order_key,'dispatched','Tracking assigned.',staff_email,shipped);
            IF shipping_state<>'dispatched' THEN
                INSERT INTO shipment_event (shipment_id,status,customer_detail,actor,created_at)
                VALUES (shipment_key,shipping_state,'Latest demo delivery update.',staff_email,changed);
                INSERT INTO customer_order_event (order_id,type,detail,actor,created_at)
                VALUES (order_key,shipping_state,'Latest demo delivery update.',staff_email,changed);
            END IF;
            same_state:=full_address->>'state'='Tamil Nadu';
            item_line:=pg_temp.demo_tax_line(title,sku_key,item_price,item_tax,same_state);
            invoice_data:=jsonb_build_object('orderNumber',order_number,'orderDate',placed,
                'seller',jsonb_build_object('legalName','Kuberangold Palace (Demo)','address','1 Test Street, Chennai 600001','state','Tamil Nadu','gstin','33ABCDE1234F1Z5','pan','ABCDE1234F'),
                'billing',full_address,'shipping',full_address,'placeOfSupply',full_address->>'state','intraState',same_state,'hsn','7113','gstRate','3',
                'lines',jsonb_build_array(item_line)||CASE WHEN fee>0 THEN jsonb_build_array(pg_temp.demo_tax_line('Delivery charges',NULL,fee,fee_tax,same_state)) ELSE '[]'::jsonb END,
                'totals',pg_temp.demo_tax_totals(order_total,item_tax+fee_tax,same_state));
            INSERT INTO invoice (order_id,issued_at,snapshot) VALUES (order_key,shipped,invoice_data) RETURNING id,number INTO invoice_key,invoice_number;
        END IF;
        IF i<=60 THEN
            returned:=delivered+interval '1 day';
            return_state:=CASE WHEN i<=50 THEN 'received' ELSE (ARRAY['requested','approved','picked_up','rejected'])[1+(i-51)%4] END;
            INSERT INTO order_return (order_id,status,reason,rejection_reason,requested_at,decided_at,decided_by,picked_up_at,received_at,inspected_by,updated_at)
            VALUES (order_key,return_state,return_reasons[1+i%4],CASE WHEN return_state='rejected' THEN 'Item did not meet the demo return conditions' END,returned,
                CASE WHEN return_state<>'requested' THEN returned+interval '2 hours' END,CASE WHEN return_state<>'requested' THEN staff_email END,
                CASE WHEN return_state IN ('picked_up','received') THEN returned+interval '5 hours' END,
                CASE WHEN return_state='received' THEN returned+interval '8 hours' END,CASE WHEN return_state='received' THEN staff_email END,returned+interval '8 hours')
            RETURNING id INTO return_key;
            INSERT INTO order_return_line VALUES (return_key,sku_key,1,item_price,
                CASE WHEN return_state='received' THEN CASE WHEN i%6=0 THEN 'write_off' ELSE 'restock' END END,
                CASE WHEN return_state='received' AND i%6=0 THEN 'Surface damage found during inspection' END);
            INSERT INTO customer_order_event (order_id,type,detail,actor,created_at)
            VALUES (order_key,'return_requested','Return request submitted.','customer',returned);
            IF return_state='received' THEN
                IF i%6<>0 THEN
                    UPDATE variant SET stock=stock+1 WHERE sku=sku_key RETURNING stock INTO stock_now;
                    INSERT INTO stock_movement (sku,change,stock_after,kind,reference,reason,actor,created_at)
                    VALUES (sku_key,1,stock_now,'return_restock',order_number,'Inspected and returned to stock',staff_email,returned+interval '8 hours');
                END IF;
                INSERT INTO credit_note (invoice_id,order_id,return_id,issued_at,snapshot)
                VALUES (invoice_key,order_key,return_key,returned+interval '8 hours',invoice_data ||
                    jsonb_build_object('invoiceNumber',invoice_number,'reason','Return received','lines',jsonb_build_array(item_line),
                        'totals',pg_temp.demo_tax_totals(item_price,item_tax,same_state)));
                refund_state:=CASE WHEN i%10=0 AND pay_method='manual' THEN 'pending' WHEN i%7=0 THEN 'failed' ELSE 'succeeded' END;
                INSERT INTO refund (payment_id,order_id,amount,destination,status,source,return_id,reason,provider_reference,failure_reason,attempts,created_by,created_at,settled_at,updated_at)
                VALUES (payment_key,order_key,item_price,CASE WHEN pay_method='manual' THEN 'bank_transfer' ELSE 'gateway' END,refund_state,'return',return_key,'Return accepted after inspection',
                    CASE WHEN refund_state='succeeded' THEN 'DEMO-REFUND-'||i END,CASE WHEN refund_state='failed' THEN 'Demo refund needs review' END,
                    CASE WHEN refund_state='pending' THEN 0 ELSE 1 END,staff_email,returned+interval '8 hours',
                    CASE WHEN refund_state='succeeded' THEN returned+interval '9 hours' END,returned+interval '9 hours') RETURNING id INTO refund_key;
                INSERT INTO refund_event (refund_id,type,detail,actor,created_at) VALUES (refund_key,'created','Return accepted after inspection',staff_email,returned+interval '8 hours');
                IF refund_state<>'pending' THEN
                    INSERT INTO refund_event (refund_id,type,detail,actor,created_at) VALUES (refund_key,refund_state,'Demo refund outcome',staff_email,returned+interval '9 hours');
                END IF;
            END IF;
        END IF;
    END LOOP;
END
$seed$;
COMMIT;
