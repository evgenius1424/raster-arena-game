/* @ts-self-types="./game.d.ts" */

export class WasmForecast {
    __destroy_into_raw() {
        const ptr = this.__wbg_ptr;
        this.__wbg_ptr = 0;
        WasmForecastFinalization.unregister(this);
        return ptr;
    }
    free() {
        const ptr = this.__destroy_into_raw();
        wasm.__wbg_wasmforecast_free(ptr, 0);
    }
    /**
     * @param {number} max_ticks
     */
    constructor(max_ticks) {
        const ret = wasm.wasmforecast_new(max_ticks);
        this.__wbg_ptr = ret;
        WasmForecastFinalization.register(this, this.__wbg_ptr, this);
        return this;
    }
    /**
     * @returns {number}
     */
    ptr() {
        const ret = wasm.wasmforecast_ptr(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * @param {number} kind
     * @param {number} x
     * @param {number} y
     * @param {number} velocity_x
     * @param {number} velocity_y
     * @param {number} age
     * @param {number} ticks
     * @param {WasmMap} map
     * @returns {number}
     */
    run(kind, x, y, velocity_x, velocity_y, age, ticks, map) {
        _assertClass(map, WasmMap);
        const ret = wasm.wasmforecast_run(this.__wbg_ptr, kind, x, y, velocity_x, velocity_y, age, ticks, map.__wbg_ptr);
        return ret >>> 0;
    }
}
if (Symbol.dispose) WasmForecast.prototype[Symbol.dispose] = WasmForecast.prototype.free;

export class WasmHost {
    __destroy_into_raw() {
        const ptr = this.__wbg_ptr;
        this.__wbg_ptr = 0;
        WasmHostFinalization.unregister(this);
        return ptr;
    }
    free() {
        const ptr = this.__destroy_into_raw();
        wasm.__wbg_wasmhost_free(ptr, 0);
    }
    /**
     * @param {number} peer
     */
    connect(peer) {
        wasm.wasmhost_connect(this.__wbg_ptr, peer);
    }
    /**
     * @param {number} peer
     */
    disconnect(peer) {
        wasm.wasmhost_disconnect(this.__wbg_ptr, peer);
    }
    /**
     * @returns {Uint8Array}
     */
    drain() {
        const ret = wasm.wasmhost_drain(this.__wbg_ptr);
        var v1 = getArrayU8FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 1, 1);
        return v1;
    }
    /**
     * @param {string} map_text
     * @param {string} map_name
     * @param {string} room_id
     * @param {number} max_players
     */
    constructor(map_text, map_name, room_id, max_players) {
        const val4 = +max_players;
        let ptr0, len0, ptr1, len1, ptr2, len2;
        try {
            ptr0 = passStringToWasm0(map_text, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
            len0 = WASM_VECTOR_LEN;
            ptr1 = passStringToWasm0(map_name, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
            len1 = WASM_VECTOR_LEN;
            ptr2 = passStringToWasm0(room_id, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
            len2 = WASM_VECTOR_LEN;
        } catch (e) {
            if (ptr2) { wasm.__wbindgen_free(ptr2, len2 * 1, 1); }
            if (ptr1) { wasm.__wbindgen_free(ptr1, len1 * 1, 1); }
            if (ptr0) { wasm.__wbindgen_free(ptr0, len0 * 1, 1); }
            throw e;
        }
        const ret = wasm.wasmhost_new(ptr0, len0, ptr1, len1, ptr2, len2, val4);
        this.__wbg_ptr = ret;
        WasmHostFinalization.register(this, this.__wbg_ptr, this);
        return this;
    }
    /**
     * @param {number} peer
     * @param {Uint8Array | number[]} bytes
     */
    receive(peer, bytes) {
        const val2 = +peer;
        const ptr0 = passArray8ToWasm0(bytes, wasm.__wbindgen_malloc);
        const len0 = WASM_VECTOR_LEN;
        wasm.wasmhost_receive(this.__wbg_ptr, val2, ptr0, len0);
    }
    /**
     * @param {string} mode
     * @param {number} time_limit_s
     * @param {number} frag_limit
     */
    set_recipe(mode, time_limit_s, frag_limit) {
        const val2 = +time_limit_s;
        const val3 = +frag_limit;
        const ptr0 = passStringToWasm0(mode, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        wasm.wasmhost_set_recipe(this.__wbg_ptr, ptr0, len0, val2, val3);
    }
    step() {
        wasm.wasmhost_step(this.__wbg_ptr);
    }
}
if (Symbol.dispose) WasmHost.prototype[Symbol.dispose] = WasmHost.prototype.free;

export class WasmMap {
    __destroy_into_raw() {
        const ptr = this.__wbg_ptr;
        this.__wbg_ptr = 0;
        WasmMapFinalization.unregister(this);
        return ptr;
    }
    free() {
        const ptr = this.__destroy_into_raw();
        wasm.__wbg_wasmmap_free(ptr, 0);
    }
    /**
     * @param {string} text
     */
    constructor(text) {
        const ptr0 = passStringToWasm0(text, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.wasmmap_new(ptr0, len0);
        this.__wbg_ptr = ret;
        WasmMapFinalization.register(this, this.__wbg_ptr, this);
        return this;
    }
}
if (Symbol.dispose) WasmMap.prototype[Symbol.dispose] = WasmMap.prototype.free;

export class WasmPlayerState {
    __destroy_into_raw() {
        const ptr = this.__wbg_ptr;
        this.__wbg_ptr = 0;
        WasmPlayerStateFinalization.unregister(this);
        return ptr;
    }
    free() {
        const ptr = this.__destroy_into_raw();
        wasm.__wbg_wasmplayerstate_free(ptr, 0);
    }
    /**
     * @param {number} x
     * @param {number} y
     * @param {number} prev_x
     * @param {number} prev_y
     * @param {number} velocity_x
     * @param {number} velocity_y
     * @param {boolean} crouch
     * @param {number} doublejump_countdown
     * @param {number} speed_jump
     * @param {boolean} dead
     * @param {WasmMap} map
     */
    import_host_state(x, y, prev_x, prev_y, velocity_x, velocity_y, crouch, doublejump_countdown, speed_jump, dead, map) {
        _assertClass(map, WasmMap);
        wasm.wasmplayerstate_import_host_state(this.__wbg_ptr, x, y, prev_x, prev_y, velocity_x, velocity_y, crouch, doublejump_countdown, speed_jump, dead, map.__wbg_ptr);
    }
    /**
     * @param {number} id
     */
    constructor(id) {
        const ret = wasm.wasmplayerstate_new(id);
        this.__wbg_ptr = ret;
        WasmPlayerStateFinalization.register(this, this.__wbg_ptr, this);
        return this;
    }
    /**
     * @returns {number}
     */
    write_row() {
        const ret = wasm.wasmplayerstate_write_row(this.__wbg_ptr);
        return ret >>> 0;
    }
}
if (Symbol.dispose) WasmPlayerState.prototype[Symbol.dispose] = WasmPlayerState.prototype.free;

export class WasmRayTracer {
    __destroy_into_raw() {
        const ptr = this.__wbg_ptr;
        this.__wbg_ptr = 0;
        WasmRayTracerFinalization.unregister(this);
        return ptr;
    }
    free() {
        const ptr = this.__destroy_into_raw();
        wasm.__wbg_wasmraytracer_free(ptr, 0);
    }
    /**
     * @returns {number}
     */
    distance() {
        const ret = wasm.wasmraytracer_distance(this.__wbg_ptr);
        return ret;
    }
    /**
     * @returns {boolean}
     */
    hit_wall() {
        const ret = wasm.wasmraytracer_hit_wall(this.__wbg_ptr);
        return ret !== 0;
    }
    constructor() {
        const ret = wasm.wasmraytracer_new();
        this.__wbg_ptr = ret;
        WasmRayTracerFinalization.register(this, this.__wbg_ptr, this);
        return this;
    }
    /**
     * @param {WasmMap} map
     * @param {number} start_x
     * @param {number} start_y
     * @param {number} angle
     * @param {number} max_distance
     */
    trace(map, start_x, start_y, angle, max_distance) {
        _assertClass(map, WasmMap);
        wasm.wasmraytracer_trace(this.__wbg_ptr, map.__wbg_ptr, start_x, start_y, angle, max_distance);
    }
    /**
     * @returns {number}
     */
    x() {
        const ret = wasm.wasmraytracer_x(this.__wbg_ptr);
        return ret;
    }
    /**
     * @returns {number}
     */
    y() {
        const ret = wasm.wasmraytracer_y(this.__wbg_ptr);
        return ret;
    }
}
if (Symbol.dispose) WasmRayTracer.prototype[Symbol.dispose] = WasmRayTracer.prototype.free;

export class WasmReplay {
    static __wrap(ptr) {
        const obj = Object.create(WasmReplay.prototype);
        obj.__wbg_ptr = ptr;
        WasmReplayFinalization.register(obj, obj.__wbg_ptr, obj);
        return obj;
    }
    __destroy_into_raw() {
        const ptr = this.__wbg_ptr;
        this.__wbg_ptr = 0;
        WasmReplayFinalization.unregister(this);
        return ptr;
    }
    free() {
        const ptr = this.__destroy_into_raw();
        wasm.__wbg_wasmreplay_free(ptr, 0);
    }
    /**
     * @returns {number}
     */
    attacker() {
        const ret = wasm.wasmreplay_attacker(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * @param {number} max_bytes
     * @returns {Uint8Array | undefined}
     */
    code(max_bytes) {
        const ret = wasm.wasmreplay_code(this.__wbg_ptr, max_bytes);
        let v1;
        if (ret[0] !== 0) {
            v1 = getArrayU8FromWasm0(ret[0], ret[1]).slice();
            wasm.__wbindgen_free(ret[0], ret[1] * 1, 1);
        }
        return v1;
    }
    /**
     * @returns {number}
     */
    events_ptr() {
        const ret = wasm.wasmreplay_events_ptr(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * @returns {number}
     */
    feat() {
        const ret = wasm.wasmreplay_feat(this.__wbg_ptr);
        return ret;
    }
    /**
     * @returns {number}
     */
    items_ptr() {
        const ret = wasm.wasmreplay_items_ptr(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * @returns {number}
     */
    kill_tick() {
        const ret = wasm.wasmreplay_kill_tick(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * @returns {string}
     */
    match_json() {
        let deferred1_0;
        let deferred1_1;
        try {
            const ret = wasm.wasmreplay_match_json(this.__wbg_ptr);
            deferred1_0 = ret[0];
            deferred1_1 = ret[1];
            return getStringFromWasm0(ret[0], ret[1]);
        } finally {
            wasm.__wbindgen_free(deferred1_0, deferred1_1, 1);
        }
    }
    /**
     * @param {string} map_text
     * @param {Uint8Array | number[]} code
     * @returns {WasmReplay | undefined}
     */
    static open(map_text, code) {
        let ptr0, len0, ptr1, len1;
        try {
            ptr0 = passStringToWasm0(map_text, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
            len0 = WASM_VECTOR_LEN;
            ptr1 = passArray8ToWasm0(code, wasm.__wbindgen_malloc);
            len1 = WASM_VECTOR_LEN;
        } catch (e) {
            if (ptr1) { wasm.__wbindgen_free(ptr1, len1 * 1, 1); }
            if (ptr0) { wasm.__wbindgen_free(ptr0, len0 * 1, 1); }
            throw e;
        }
        const ret = wasm.wasmreplay_open(ptr0, len0, ptr1, len1);
        return ret === 0 ? undefined : WasmReplay.__wrap(ret);
    }
    /**
     * @returns {Uint32Array}
     */
    player_ids() {
        const ret = wasm.wasmreplay_player_ids(this.__wbg_ptr);
        var v1 = getArrayU32FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 4, 4);
        return v1;
    }
    /**
     * @returns {number}
     */
    projectiles_ptr() {
        const ret = wasm.wasmreplay_projectiles_ptr(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * @param {number} id
     * @param {WasmPlayerState} out
     * @returns {boolean}
     */
    read_player(id, out) {
        _assertClass(out, WasmPlayerState);
        const ret = wasm.wasmreplay_read_player(this.__wbg_ptr, id, out.__wbg_ptr);
        return ret !== 0;
    }
    rewind() {
        wasm.wasmreplay_rewind(this.__wbg_ptr);
    }
    /**
     * @returns {boolean}
     */
    step() {
        const ret = wasm.wasmreplay_step(this.__wbg_ptr);
        return ret !== 0;
    }
    /**
     * @returns {number}
     */
    tick() {
        const ret = wasm.wasmreplay_tick(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * @returns {number}
     */
    ticks() {
        const ret = wasm.wasmreplay_ticks(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * @returns {number}
     */
    victim() {
        const ret = wasm.wasmreplay_victim(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * @returns {number}
     */
    weapon() {
        const ret = wasm.wasmreplay_weapon(this.__wbg_ptr);
        return ret;
    }
    /**
     * @returns {number}
     */
    write_events() {
        const ret = wasm.wasmreplay_write_events(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * @returns {number}
     */
    write_items() {
        const ret = wasm.wasmreplay_write_items(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * @returns {number}
     */
    write_projectiles() {
        const ret = wasm.wasmreplay_write_projectiles(this.__wbg_ptr);
        return ret >>> 0;
    }
}
if (Symbol.dispose) WasmReplay.prototype[Symbol.dispose] = WasmReplay.prototype.free;

export class WasmReplica {
    __destroy_into_raw() {
        const ptr = this.__wbg_ptr;
        this.__wbg_ptr = 0;
        WasmReplicaFinalization.unregister(this);
        return ptr;
    }
    free() {
        const ptr = this.__destroy_into_raw();
        wasm.__wbg_wasmreplica_free(ptr, 0);
    }
    /**
     * @returns {number}
     */
    corrections_ptr() {
        const ret = wasm.wasmreplica_corrections_ptr(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * @returns {number}
     */
    events_ptr() {
        const ret = wasm.wasmreplica_events_ptr(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * @param {number} index
     * @returns {WasmReplay | undefined}
     */
    highlight(index) {
        const ret = wasm.wasmreplica_highlight(this.__wbg_ptr, index);
        return ret === 0 ? undefined : WasmReplay.__wrap(ret);
    }
    /**
     * @returns {number}
     */
    highlight_count() {
        const ret = wasm.wasmreplica_highlight_count(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * @returns {number}
     */
    items_ptr() {
        const ret = wasm.wasmreplica_items_ptr(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * @returns {string}
     */
    match_json() {
        let deferred1_0;
        let deferred1_1;
        try {
            const ret = wasm.wasmreplica_match_json(this.__wbg_ptr);
            deferred1_0 = ret[0];
            deferred1_1 = ret[1];
            return getStringFromWasm0(ret[0], ret[1]);
        } finally {
            wasm.__wbindgen_free(deferred1_0, deferred1_1, 1);
        }
    }
    /**
     * @returns {number}
     */
    match_version() {
        const ret = wasm.wasmreplica_match_version(this.__wbg_ptr);
        return ret;
    }
    /**
     * @param {string} map_text
     * @param {string} map_name
     * @param {number} tick_rate
     * @param {number} player_id
     */
    constructor(map_text, map_name, tick_rate, player_id) {
        const val3 = +tick_rate;
        const val4 = +player_id;
        let ptr0, len0, ptr1, len1;
        try {
            ptr0 = passStringToWasm0(map_text, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
            len0 = WASM_VECTOR_LEN;
            ptr1 = passStringToWasm0(map_name, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
            len1 = WASM_VECTOR_LEN;
        } catch (e) {
            if (ptr1) { wasm.__wbindgen_free(ptr1, len1 * 1, 1); }
            if (ptr0) { wasm.__wbindgen_free(ptr0, len0 * 1, 1); }
            throw e;
        }
        const ret = wasm.wasmreplica_new(ptr0, len0, ptr1, len1, val3, val4);
        this.__wbg_ptr = ret;
        WasmReplicaFinalization.register(this, this.__wbg_ptr, this);
        return this;
    }
    /**
     * @returns {number}
     */
    packet_ptr() {
        const ret = wasm.wasmreplica_packet_ptr(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * @returns {number}
     */
    player_ids_ptr() {
        const ret = wasm.wasmreplica_player_ids_ptr(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * @returns {boolean}
     */
    prepare() {
        const ret = wasm.wasmreplica_prepare(this.__wbg_ptr);
        return ret !== 0;
    }
    /**
     * @returns {number}
     */
    projectiles_ptr() {
        const ret = wasm.wasmreplica_projectiles_ptr(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * @param {number} id
     * @param {WasmPlayerState} out
     * @returns {boolean}
     */
    read_player(id, out) {
        _assertClass(out, WasmPlayerState);
        const ret = wasm.wasmreplica_read_player(this.__wbg_ptr, id, out.__wbg_ptr);
        return ret !== 0;
    }
    /**
     * @param {Uint8Array | number[]} bytes
     */
    receive(bytes) {
        const ptr0 = passArray8ToWasm0(bytes, wasm.__wbindgen_malloc);
        const len0 = WASM_VECTOR_LEN;
        wasm.wasmreplica_receive(this.__wbg_ptr, ptr0, len0);
    }
    /**
     * @returns {number}
     */
    recoveries() {
        const ret = wasm.wasmreplica_recoveries(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * @returns {number}
     */
    resets() {
        const ret = wasm.wasmreplica_resets(this.__wbg_ptr);
        return ret;
    }
    /**
     * @param {number} keys
     * @param {boolean} fire
     * @param {number} aim_angle
     * @param {boolean} facing_left
     * @param {number} weapon_switch
     * @param {number} weapon_scroll
     * @returns {boolean}
     */
    step(keys, fire, aim_angle, facing_left, weapon_switch, weapon_scroll) {
        const ret = wasm.wasmreplica_step(this.__wbg_ptr, keys, fire, aim_angle, facing_left, weapon_switch, weapon_scroll);
        return ret !== 0;
    }
    /**
     * @returns {number}
     */
    tick() {
        const ret = wasm.wasmreplica_tick(this.__wbg_ptr);
        return ret;
    }
    /**
     * @returns {number}
     */
    ticks_ahead() {
        const ret = wasm.wasmreplica_ticks_ahead(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * @returns {number}
     */
    write_corrections() {
        const ret = wasm.wasmreplica_write_corrections(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * @returns {number}
     */
    write_events() {
        const ret = wasm.wasmreplica_write_events(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * @returns {number}
     */
    write_items() {
        const ret = wasm.wasmreplica_write_items(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * @returns {number}
     */
    write_packet() {
        const ret = wasm.wasmreplica_write_packet(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * @returns {number}
     */
    write_player_ids() {
        const ret = wasm.wasmreplica_write_player_ids(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * @returns {number}
     */
    write_projectiles() {
        const ret = wasm.wasmreplica_write_projectiles(this.__wbg_ptr);
        return ret >>> 0;
    }
}
if (Symbol.dispose) WasmReplica.prototype[Symbol.dispose] = WasmReplica.prototype.free;

export class WasmRollout {
    __destroy_into_raw() {
        const ptr = this.__wbg_ptr;
        this.__wbg_ptr = 0;
        WasmRolloutFinalization.unregister(this);
        return ptr;
    }
    free() {
        const ptr = this.__destroy_into_raw();
        wasm.__wbg_wasmrollout_free(ptr, 0);
    }
    /**
     * @returns {number}
     */
    keys_ptr() {
        const ret = wasm.wasmrollout_keys_ptr(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * @param {number} max_ticks
     */
    constructor(max_ticks) {
        const ret = wasm.wasmrollout_new(max_ticks);
        this.__wbg_ptr = ret;
        WasmRolloutFinalization.register(this, this.__wbg_ptr, this);
        return this;
    }
    /**
     * @returns {number}
     */
    out_ptr() {
        const ret = wasm.wasmrollout_out_ptr(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * @param {WasmPlayerState} start
     * @param {number} ticks
     * @param {WasmMap} map
     */
    run(start, ticks, map) {
        _assertClass(start, WasmPlayerState);
        _assertClass(map, WasmMap);
        wasm.wasmrollout_run(this.__wbg_ptr, start.__wbg_ptr, ticks, map.__wbg_ptr);
    }
}
if (Symbol.dispose) WasmRollout.prototype[Symbol.dispose] = WasmRollout.prototype.free;

export class WasmSim {
    __destroy_into_raw() {
        const ptr = this.__wbg_ptr;
        this.__wbg_ptr = 0;
        WasmSimFinalization.unregister(this);
        return ptr;
    }
    free() {
        const ptr = this.__destroy_into_raw();
        wasm.__wbg_wasmsim_free(ptr, 0);
    }
    /**
     * @returns {number}
     */
    checksum() {
        const ret = wasm.wasmsim_checksum(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * @param {number} id
     * @param {number} keys
     * @param {boolean} fire
     * @param {number} aim_angle
     * @param {boolean} facing_left
     * @param {number} weapon_switch
     * @param {number} weapon_scroll
     */
    drive(id, keys, fire, aim_angle, facing_left, weapon_switch, weapon_scroll) {
        wasm.wasmsim_drive(this.__wbg_ptr, id, keys, fire, aim_angle, facing_left, weapon_switch, weapon_scroll);
    }
    /**
     * @param {number} id
     * @param {number} weapon
     */
    equip(id, weapon) {
        wasm.wasmsim_equip(this.__wbg_ptr, id, weapon);
    }
    /**
     * @returns {number}
     */
    events_ptr() {
        const ret = wasm.wasmsim_events_ptr(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * @param {number} id
     */
    favour(id) {
        wasm.wasmsim_favour(this.__wbg_ptr, id);
    }
    /**
     * @param {number} index
     * @returns {WasmReplay | undefined}
     */
    highlight(index) {
        const ret = wasm.wasmsim_highlight(this.__wbg_ptr, index);
        return ret === 0 ? undefined : WasmReplay.__wrap(ret);
    }
    /**
     * @returns {number}
     */
    highlight_count() {
        const ret = wasm.wasmsim_highlight_count(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * @returns {number}
     */
    items_ptr() {
        const ret = wasm.wasmsim_items_ptr(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * @param {number} id
     * @param {string} name
     * @returns {boolean}
     */
    join(id, name) {
        const val2 = +id;
        const ptr0 = passStringToWasm0(name, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.wasmsim_join(this.__wbg_ptr, val2, ptr0, len0);
        return ret !== 0;
    }
    /**
     * @param {number} id
     */
    leave(id) {
        wasm.wasmsim_leave(this.__wbg_ptr, id);
    }
    /**
     * @param {string} map_text
     * @param {string} map_name
     */
    load_map(map_text, map_name) {
        let ptr0, len0, ptr1, len1;
        try {
            ptr0 = passStringToWasm0(map_text, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
            len0 = WASM_VECTOR_LEN;
            ptr1 = passStringToWasm0(map_name, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
            len1 = WASM_VECTOR_LEN;
        } catch (e) {
            if (ptr1) { wasm.__wbindgen_free(ptr1, len1 * 1, 1); }
            if (ptr0) { wasm.__wbindgen_free(ptr0, len0 * 1, 1); }
            throw e;
        }
        wasm.wasmsim_load_map(this.__wbg_ptr, ptr0, len0, ptr1, len1);
    }
    /**
     * @returns {string}
     */
    match_json() {
        let deferred1_0;
        let deferred1_1;
        try {
            const ret = wasm.wasmsim_match_json(this.__wbg_ptr);
            deferred1_0 = ret[0];
            deferred1_1 = ret[1];
            return getStringFromWasm0(ret[0], ret[1]);
        } finally {
            wasm.__wbindgen_free(deferred1_0, deferred1_1, 1);
        }
    }
    /**
     * @returns {number}
     */
    match_version() {
        const ret = wasm.wasmsim_match_version(this.__wbg_ptr);
        return ret;
    }
    /**
     * @param {string} map_text
     * @param {string} map_name
     * @param {string} seed
     * @param {number} tick_rate
     */
    constructor(map_text, map_name, seed, tick_rate) {
        const val4 = +tick_rate;
        let ptr0, len0, ptr1, len1, ptr2, len2;
        try {
            ptr0 = passStringToWasm0(map_text, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
            len0 = WASM_VECTOR_LEN;
            ptr1 = passStringToWasm0(map_name, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
            len1 = WASM_VECTOR_LEN;
            ptr2 = passStringToWasm0(seed, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
            len2 = WASM_VECTOR_LEN;
        } catch (e) {
            if (ptr2) { wasm.__wbindgen_free(ptr2, len2 * 1, 1); }
            if (ptr1) { wasm.__wbindgen_free(ptr1, len1 * 1, 1); }
            if (ptr0) { wasm.__wbindgen_free(ptr0, len0 * 1, 1); }
            throw e;
        }
        const ret = wasm.wasmsim_new(ptr0, len0, ptr1, len1, ptr2, len2, val4);
        this.__wbg_ptr = ret;
        WasmSimFinalization.register(this, this.__wbg_ptr, this);
        return this;
    }
    /**
     * @param {number} id
     * @param {number} x
     * @param {number} y
     */
    place(id, x, y) {
        wasm.wasmsim_place(this.__wbg_ptr, id, x, y);
    }
    /**
     * @returns {number}
     */
    projectiles_ptr() {
        const ret = wasm.wasmsim_projectiles_ptr(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * @param {number} id
     * @param {WasmPlayerState} out
     * @returns {boolean}
     */
    read_player(id, out) {
        _assertClass(out, WasmPlayerState);
        const ret = wasm.wasmsim_read_player(this.__wbg_ptr, id, out.__wbg_ptr);
        return ret !== 0;
    }
    /**
     * @param {number} id
     * @param {string} name
     */
    rename(id, name) {
        const val2 = +id;
        const ptr0 = passStringToWasm0(name, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        wasm.wasmsim_rename(this.__wbg_ptr, val2, ptr0, len0);
    }
    /**
     * @param {number} id
     * @param {string} mode
     * @param {number} time_limit_s
     * @param {number} frag_limit
     */
    request_recipe(id, mode, time_limit_s, frag_limit) {
        const val2 = +id;
        const val3 = +time_limit_s;
        const val4 = +frag_limit;
        const ptr0 = passStringToWasm0(mode, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        wasm.wasmsim_request_recipe(this.__wbg_ptr, val2, ptr0, len0, val3, val4);
    }
    /**
     * @returns {number}
     */
    resets() {
        const ret = wasm.wasmsim_resets(this.__wbg_ptr);
        return ret >>> 0;
    }
    restart() {
        wasm.wasmsim_restart(this.__wbg_ptr);
    }
    /**
     * @param {number} id
     * @param {number | null} [look]
     * @param {number | null} [color]
     */
    set_outfit(id, look, color) {
        wasm.wasmsim_set_outfit(this.__wbg_ptr, id, isLikeNone(look) ? 0xFFFFFF : look, isLikeNone(color) ? 0xFFFFFF : color);
    }
    /**
     * @param {number} id
     * @param {boolean} ready
     */
    set_ready(id, ready) {
        wasm.wasmsim_set_ready(this.__wbg_ptr, id, ready);
    }
    /**
     * @param {string} mode
     * @param {number} time_limit_s
     * @param {number} frag_limit
     */
    set_recipe(mode, time_limit_s, frag_limit) {
        const val2 = +time_limit_s;
        const val3 = +frag_limit;
        const ptr0 = passStringToWasm0(mode, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        wasm.wasmsim_set_recipe(this.__wbg_ptr, ptr0, len0, val2, val3);
    }
    step() {
        wasm.wasmsim_step(this.__wbg_ptr);
    }
    /**
     * @returns {number}
     */
    write_events() {
        const ret = wasm.wasmsim_write_events(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * @returns {number}
     */
    write_items() {
        const ret = wasm.wasmsim_write_items(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * @returns {number}
     */
    write_projectiles() {
        const ret = wasm.wasmsim_write_projectiles(this.__wbg_ptr);
        return ret >>> 0;
    }
}
if (Symbol.dispose) WasmSim.prototype[Symbol.dispose] = WasmSim.prototype.free;

export class WasmWeaponKernel {
    __destroy_into_raw() {
        const ptr = this.__wbg_ptr;
        this.__wbg_ptr = 0;
        WasmWeaponKernelFinalization.unregister(this);
        return ptr;
    }
    free() {
        const ptr = this.__destroy_into_raw();
        wasm.__wbg_wasmweaponkernel_free(ptr, 0);
    }
    /**
     * @param {WasmMap} map
     * @param {number} x
     * @param {number} y
     * @param {boolean} crouch
     * @param {number} aim_angle
     * @param {number} weapon_id
     */
    fire_origin(map, x, y, crouch, aim_angle, weapon_id) {
        _assertClass(map, WasmMap);
        wasm.wasmweaponkernel_fire_origin(this.__wbg_ptr, map.__wbg_ptr, x, y, crouch, aim_angle, weapon_id);
    }
    constructor() {
        const ret = wasm.wasmweaponkernel_new();
        this.__wbg_ptr = ret;
        WasmWeaponKernelFinalization.register(this, this.__wbg_ptr, this);
        return this;
    }
    /**
     * @returns {number}
     */
    origin_x() {
        const ret = wasm.wasmweaponkernel_origin_x(this.__wbg_ptr);
        return ret;
    }
    /**
     * @returns {number}
     */
    origin_y() {
        const ret = wasm.wasmweaponkernel_origin_y(this.__wbg_ptr);
        return ret;
    }
}
if (Symbol.dispose) WasmWeaponKernel.prototype[Symbol.dispose] = WasmWeaponKernel.prototype.free;

/**
 * @param {number} angle
 * @param {boolean} facing_left
 * @returns {number}
 */
export function aim_pitch(angle, facing_left) {
    const ret = wasm.aim_pitch(angle, facing_left);
    return ret;
}

/**
 * @param {number | null | undefined} previous
 * @param {number} usable
 * @param {number} current
 * @param {boolean} fire
 * @param {string} mode
 * @returns {number}
 */
export function auto_switch(previous, usable, current, fire, mode) {
    const val2 = +(isLikeNone(previous) ? 0xFFFFFF : previous);
    const val3 = +usable;
    const val4 = +current;
    const val5 = +fire;
    const ptr0 = passStringToWasm0(mode, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
    const len0 = WASM_VECTOR_LEN;
    const ret = wasm.auto_switch(val2, val3, val4, val5, ptr0, len0);
    return ret;
}

/**
 * @param {number} weapon_id
 * @returns {number}
 */
export function get_barrel_length(weapon_id) {
    const ret = wasm.get_barrel_length(weapon_id);
    return ret;
}

/**
 * @returns {number}
 */
export function get_boost_duration() {
    const ret = wasm.get_boost_duration();
    return ret;
}

/**
 * @param {number} weapon_id
 * @returns {number}
 */
export function get_damage(weapon_id) {
    const ret = wasm.get_damage(weapon_id);
    return ret;
}

/**
 * @param {number} weapon_id
 * @returns {number}
 */
export function get_default_ammo(weapon_id) {
    const ret = wasm.get_default_ammo(weapon_id);
    return ret;
}

/**
 * @param {number} weapon_id
 * @returns {number}
 */
export function get_fire_rate(weapon_id) {
    const ret = wasm.get_fire_rate(weapon_id);
    return ret;
}

/**
 * @returns {number}
 */
export function get_gauntlet_range() {
    const ret = wasm.get_gauntlet_range();
    return ret;
}

/**
 * @returns {number}
 */
export function get_grenade_gravity() {
    const ret = wasm.get_grenade_gravity();
    return ret;
}

/**
 * @returns {number}
 */
export function get_grenade_loft() {
    const ret = wasm.get_grenade_loft();
    return ret;
}

/**
 * @returns {number}
 */
export function get_grenade_max_fall_speed() {
    const ret = wasm.get_grenade_max_fall_speed();
    return ret;
}

/**
 * @returns {number}
 */
export function get_max_armor() {
    const ret = wasm.get_max_armor();
    return ret;
}

/**
 * @returns {number}
 */
export function get_max_health() {
    const ret = wasm.get_max_health();
    return ret;
}

/**
 * @returns {number}
 */
export function get_mega_health() {
    const ret = wasm.get_mega_health();
    return ret;
}

/**
 * @returns {number}
 */
export function get_pickup_radius() {
    const ret = wasm.get_pickup_radius();
    return ret;
}

/**
 * @returns {number}
 */
export function get_plasma_splash_radius() {
    const ret = wasm.get_plasma_splash_radius();
    return ret;
}

/**
 * @returns {number}
 */
export function get_player_half_h() {
    const ret = wasm.get_player_half_h();
    return ret;
}

/**
 * @param {number} weapon_id
 * @returns {number}
 */
export function get_projectile_speed(weapon_id) {
    const ret = wasm.get_projectile_speed(weapon_id);
    return ret;
}

/**
 * @returns {number}
 */
export function get_shaft_range() {
    const ret = wasm.get_shaft_range();
    return ret;
}

/**
 * @param {number} weapon_id
 * @returns {number}
 */
export function get_splash_radius(weapon_id) {
    const ret = wasm.get_splash_radius(weapon_id);
    return ret;
}

/**
 * @returns {number}
 */
export function get_tick_millis() {
    const ret = wasm.get_tick_millis();
    return ret >>> 0;
}

/**
 * @returns {number}
 */
export function get_tile_h() {
    const ret = wasm.get_tile_h();
    return ret;
}

/**
 * @returns {number}
 */
export function get_tile_w() {
    const ret = wasm.get_tile_w();
    return ret;
}

/**
 * @returns {number}
 */
export function get_weapon_count() {
    const ret = wasm.get_weapon_count();
    return ret >>> 0;
}

/**
 * @param {boolean} crouch
 * @returns {number}
 */
export function get_weapon_pivot_x(crouch) {
    const ret = wasm.get_weapon_pivot_x(crouch);
    return ret;
}

/**
 * @param {boolean} crouch
 * @returns {number}
 */
export function get_weapon_pivot_y(crouch) {
    const ret = wasm.get_weapon_pivot_y(crouch);
    return ret;
}

/**
 * @param {number} start_x
 * @param {number} start_y
 * @param {number} end_x
 * @param {number} end_y
 * @param {number} player_x
 * @param {number} player_y
 * @param {boolean} crouch
 * @returns {number}
 */
export function hitscan_reach(start_x, start_y, end_x, end_y, player_x, player_y, crouch) {
    const ret = wasm.hitscan_reach(start_x, start_y, end_x, end_y, player_x, player_y, crouch);
    return ret;
}

/**
 * @param {string} text
 * @returns {number}
 */
export function map_fingerprint(text) {
    const ptr0 = passStringToWasm0(text, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
    const len0 = WASM_VECTOR_LEN;
    const ret = wasm.map_fingerprint(ptr0, len0);
    return ret >>> 0;
}

/**
 * @param {string} text
 * @returns {string}
 */
export function map_view(text) {
    let deferred2_0;
    let deferred2_1;
    try {
        const ptr0 = passStringToWasm0(text, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.map_view(ptr0, len0);
        deferred2_0 = ret[0];
        deferred2_1 = ret[1];
        return getStringFromWasm0(ret[0], ret[1]);
    } finally {
        wasm.__wbindgen_free(deferred2_0, deferred2_1, 1);
    }
}

/**
 * @param {boolean} left
 * @param {boolean} right
 * @param {boolean} wanted_left
 * @param {boolean} was_running
 * @param {boolean} facing_left
 * @param {number} velocity_x
 * @returns {boolean}
 */
export function resolve_facing(left, right, wanted_left, was_running, facing_left, velocity_x) {
    const ret = wasm.resolve_facing(left, right, wanted_left, was_running, facing_left, velocity_x);
    return ret !== 0;
}

/**
 * @param {number} angle
 * @param {boolean} facing_left
 * @param {boolean} next_left
 * @param {number} delta
 * @returns {number}
 */
export function steer_aim(angle, facing_left, next_left, delta) {
    const ret = wasm.steer_aim(angle, facing_left, next_left, delta);
    return ret;
}

/**
 * @param {WasmMap} map
 * @param {number} x
 * @param {number} y
 * @param {number} angle
 * @param {number} max_distance
 * @returns {number}
 */
export function wall_distance(map, x, y, angle, max_distance) {
    _assertClass(map, WasmMap);
    const ret = wasm.wall_distance(map.__wbg_ptr, x, y, angle, max_distance);
    return ret;
}

/**
 * @param {Uint8Array | number[]} bytes
 * @returns {any}
 */
export function wasm_decode_server_message(bytes) {
    const ptr0 = passArray8ToWasm0(bytes, wasm.__wbindgen_malloc);
    const len0 = WASM_VECTOR_LEN;
    const ret = wasm.wasm_decode_server_message(ptr0, len0);
    return ret;
}

/**
 * @param {string} username
 * @param {number | null} [look]
 * @param {number | null} [color]
 * @returns {Uint8Array}
 */
export function wasm_encode_hello(username, look, color) {
    const val2 = +(isLikeNone(look) ? 0xFFFFFF : look);
    const val3 = +(isLikeNone(color) ? 0xFFFFFF : color);
    const ptr0 = passStringToWasm0(username, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
    const len0 = WASM_VECTOR_LEN;
    const ret = wasm.wasm_encode_hello(ptr0, len0, val2, val3);
    var v4 = getArrayU8FromWasm0(ret[0], ret[1]).slice();
    wasm.__wbindgen_free(ret[0], ret[1] * 1, 1);
    return v4;
}

/**
 * @param {string} room_id
 * @param {string} map
 * @returns {Uint8Array}
 */
export function wasm_encode_join_room(room_id, map) {
    let ptr0, len0, ptr1, len1;
    try {
        ptr0 = passStringToWasm0(room_id, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        len0 = WASM_VECTOR_LEN;
        ptr1 = passStringToWasm0(map, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        len1 = WASM_VECTOR_LEN;
    } catch (e) {
        if (ptr1) { wasm.__wbindgen_free(ptr1, len1 * 1, 1); }
        if (ptr0) { wasm.__wbindgen_free(ptr0, len0 * 1, 1); }
        throw e;
    }
    const ret = wasm.wasm_encode_join_room(ptr0, len0, ptr1, len1);
    var v3 = getArrayU8FromWasm0(ret[0], ret[1]).slice();
    wasm.__wbindgen_free(ret[0], ret[1] * 1, 1);
    return v3;
}

/**
 * @param {bigint} client_time_ms
 * @returns {Uint8Array}
 */
export function wasm_encode_ping(client_time_ms) {
    const ret = wasm.wasm_encode_ping(client_time_ms);
    var v1 = getArrayU8FromWasm0(ret[0], ret[1]).slice();
    wasm.__wbindgen_free(ret[0], ret[1] * 1, 1);
    return v1;
}

/**
 * @param {boolean} ready
 * @returns {Uint8Array}
 */
export function wasm_encode_ready(ready) {
    const ret = wasm.wasm_encode_ready(ready);
    var v1 = getArrayU8FromWasm0(ret[0], ret[1]).slice();
    wasm.__wbindgen_free(ret[0], ret[1] * 1, 1);
    return v1;
}

/**
 * @param {string} mode
 * @param {number} time_limit_s
 * @param {number} frag_limit
 * @returns {Uint8Array}
 */
export function wasm_encode_recipe(mode, time_limit_s, frag_limit) {
    const val2 = +time_limit_s;
    const val3 = +frag_limit;
    const ptr0 = passStringToWasm0(mode, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
    const len0 = WASM_VECTOR_LEN;
    const ret = wasm.wasm_encode_recipe(ptr0, len0, val2, val3);
    var v4 = getArrayU8FromWasm0(ret[0], ret[1]).slice();
    wasm.__wbindgen_free(ret[0], ret[1] * 1, 1);
    return v4;
}

/**
 * @param {number} kind
 * @returns {boolean}
 */
export function wasm_is_sim_message(kind) {
    const ret = wasm.wasm_is_sim_message(kind);
    return ret !== 0;
}

/**
 * @returns {number}
 */
export function wasm_protocol_version() {
    const ret = wasm.wasm_protocol_version();
    return ret;
}
function __wbg_get_imports() {
    const import0 = {
        __proto__: null,
        __wbg___wbindgen_throw_4c88d8bf264fd984: function(arg0, arg1) {
            throw new Error(getStringFromWasm0(arg0, arg1));
        },
        __wbg_new_cd4348290afae586: function() {
            const ret = new Object();
            return ret;
        },
        __wbg_set_2793479888329cb6: function() { return handleError(function (arg0, arg1, arg2) {
            const ret = Reflect.set(arg0, arg1, arg2);
            return ret;
        }, arguments); },
        __wbindgen_generic_0000000000000001: function(arg0) {
            // Cast intrinsic for `F64 -> Externref`.
            const ret = arg0;
            return ret;
        },
        __wbindgen_generic_0000000000000002: function(arg0, arg1) {
            // Cast intrinsic for `Ref(String) -> Externref`.
            const ret = getStringFromWasm0(arg0, arg1);
            return ret;
        },
        __wbindgen_init_externref_table: function() {
            const table = wasm.__wbindgen_externrefs;
            table.set(0, undefined);
            table.set(1024, undefined);
            table.set(1025, null);
            table.set(1026, true);
            table.set(1027, false);
        },
    };
    return {
        __proto__: null,
        "./game_bg.js": import0,
    };
}

const WasmForecastFinalization = (typeof FinalizationRegistry === 'undefined')
    ? { register: () => {}, unregister: () => {} }
    : new FinalizationRegistry(ptr => wasm.__wbg_wasmforecast_free(ptr, 1));
const WasmHostFinalization = (typeof FinalizationRegistry === 'undefined')
    ? { register: () => {}, unregister: () => {} }
    : new FinalizationRegistry(ptr => wasm.__wbg_wasmhost_free(ptr, 1));
const WasmMapFinalization = (typeof FinalizationRegistry === 'undefined')
    ? { register: () => {}, unregister: () => {} }
    : new FinalizationRegistry(ptr => wasm.__wbg_wasmmap_free(ptr, 1));
const WasmPlayerStateFinalization = (typeof FinalizationRegistry === 'undefined')
    ? { register: () => {}, unregister: () => {} }
    : new FinalizationRegistry(ptr => wasm.__wbg_wasmplayerstate_free(ptr, 1));
const WasmRayTracerFinalization = (typeof FinalizationRegistry === 'undefined')
    ? { register: () => {}, unregister: () => {} }
    : new FinalizationRegistry(ptr => wasm.__wbg_wasmraytracer_free(ptr, 1));
const WasmReplayFinalization = (typeof FinalizationRegistry === 'undefined')
    ? { register: () => {}, unregister: () => {} }
    : new FinalizationRegistry(ptr => wasm.__wbg_wasmreplay_free(ptr, 1));
const WasmReplicaFinalization = (typeof FinalizationRegistry === 'undefined')
    ? { register: () => {}, unregister: () => {} }
    : new FinalizationRegistry(ptr => wasm.__wbg_wasmreplica_free(ptr, 1));
const WasmRolloutFinalization = (typeof FinalizationRegistry === 'undefined')
    ? { register: () => {}, unregister: () => {} }
    : new FinalizationRegistry(ptr => wasm.__wbg_wasmrollout_free(ptr, 1));
const WasmSimFinalization = (typeof FinalizationRegistry === 'undefined')
    ? { register: () => {}, unregister: () => {} }
    : new FinalizationRegistry(ptr => wasm.__wbg_wasmsim_free(ptr, 1));
const WasmWeaponKernelFinalization = (typeof FinalizationRegistry === 'undefined')
    ? { register: () => {}, unregister: () => {} }
    : new FinalizationRegistry(ptr => wasm.__wbg_wasmweaponkernel_free(ptr, 1));

function addToExternrefTable0(obj) {
    const idx = wasm.__externref_table_alloc();
    wasm.__wbindgen_externrefs.set(idx, obj);
    return idx;
}

function _assertClass(instance, klass) {
    if (!(instance instanceof klass)) {
        throw new Error(`expected instance of ${klass.name}`);
    }
}

function getArrayU32FromWasm0(ptr, len) {
    ptr = ptr >>> 0;
    return getUint32ArrayMemory0().subarray(ptr / 4, ptr / 4 + len);
}

function getArrayU8FromWasm0(ptr, len) {
    ptr = ptr >>> 0;
    return getUint8ArrayMemory0().subarray(ptr / 1, ptr / 1 + len);
}

function getStringFromWasm0(ptr, len) {
    ptr = ptr >>> 0;
    return decodeText(getUint8ArrayMemory0().subarray(ptr, ptr + len));
}

let cachedUint32ArrayMemory0 = null;
function getUint32ArrayMemory0() {
    if (cachedUint32ArrayMemory0 === null || cachedUint32ArrayMemory0.byteLength === 0) {
        cachedUint32ArrayMemory0 = new Uint32Array(wasm.memory.buffer);
    }
    return cachedUint32ArrayMemory0;
}

let cachedUint8ArrayMemory0 = null;
function getUint8ArrayMemory0() {
    if (cachedUint8ArrayMemory0 === null || cachedUint8ArrayMemory0.byteLength === 0) {
        cachedUint8ArrayMemory0 = new Uint8Array(wasm.memory.buffer);
    }
    return cachedUint8ArrayMemory0;
}

function handleError(f, args) {
    try {
        return f.apply(this, args);
    } catch (e) {
        const idx = addToExternrefTable0(e);
        wasm.__wbindgen_exn_store(idx);
    }
}

function isLikeNone(x) {
    return x === undefined || x === null;
}

function passArray8ToWasm0(arg, malloc) {
    const ptr = malloc(arg.length * 1, 1) >>> 0;
    getUint8ArrayMemory0().set(arg, ptr / 1);
    WASM_VECTOR_LEN = arg.length;
    return ptr;
}

function passStringToWasm0(arg, malloc, realloc) {
    if (realloc === undefined) {
        const buf = cachedTextEncoder.encode(arg);
        const ptr = malloc(buf.length, 1) >>> 0;
        getUint8ArrayMemory0().subarray(ptr, ptr + buf.length).set(buf);
        WASM_VECTOR_LEN = buf.length;
        return ptr;
    }

    let len = arg.length;
    let ptr = malloc(len, 1) >>> 0;

    const mem = getUint8ArrayMemory0();

    let offset = 0;

    for (; offset < len; offset++) {
        const code = arg.charCodeAt(offset);
        if (code > 0x7F) break;
        mem[ptr + offset] = code;
    }
    if (offset !== len) {
        if (offset !== 0) {
            arg = arg.slice(offset);
        }
        ptr = realloc(ptr, len, len = offset + arg.length * 3, 1) >>> 0;
        const view = getUint8ArrayMemory0().subarray(ptr + offset, ptr + len);
        const ret = cachedTextEncoder.encodeInto(arg, view);

        offset += ret.written;
        ptr = realloc(ptr, len, offset, 1) >>> 0;
    }

    WASM_VECTOR_LEN = offset;
    return ptr;
}

let cachedTextDecoder = new TextDecoder('utf-8', { ignoreBOM: true });
cachedTextDecoder.decode();
const MAX_SAFARI_DECODE_BYTES = 2146435072;
let numBytesDecoded = 0;
function decodeText(bytes) {
    numBytesDecoded += bytes.length;
    if (numBytesDecoded >= MAX_SAFARI_DECODE_BYTES) {
        cachedTextDecoder = new TextDecoder('utf-8', { ignoreBOM: true });
        cachedTextDecoder.decode();
        numBytesDecoded = bytes.length;
    }
    return cachedTextDecoder.decode(bytes);
}

const cachedTextEncoder = new TextEncoder();

if (!('encodeInto' in cachedTextEncoder)) {
    cachedTextEncoder.encodeInto = function (arg, view) {
        const buf = cachedTextEncoder.encode(arg);
        view.set(buf);
        return {
            read: arg.length,
            written: buf.length
        };
    };
}

let WASM_VECTOR_LEN = 0;

let wasmModule, wasmInstance, wasm;
function __wbg_finalize_init(instance, module) {
    wasmInstance = instance;
    wasm = instance.exports;
    wasmModule = module;
    cachedUint32ArrayMemory0 = null;
    cachedUint8ArrayMemory0 = null;
    wasm.__wbindgen_start();
    return wasm;
}

async function __wbg_load(module, imports) {
    if (typeof Response === 'function' && module instanceof Response) {
        if (!module.ok) {
            throw new Error(`failed to fetch Wasm: ${module.status} ${module.statusText} fetching '${module.url}'`);
        }

        if (typeof WebAssembly.instantiateStreaming === 'function') {
            try {
                return await WebAssembly.instantiateStreaming(module, imports);
            } catch (e) {
                const validResponse = expectedResponseType(module.type);

                if (validResponse && module.headers.get('Content-Type') !== 'application/wasm') {
                    console.warn("`WebAssembly.instantiateStreaming` failed because your server does not serve Wasm with `application/wasm` MIME type. Falling back to `WebAssembly.instantiate` which is slower. Original error:\n", e);

                } else { throw e; }
            }
        }

        const bytes = await module.arrayBuffer();
        return await WebAssembly.instantiate(bytes, imports);
    } else {
        const instance = await WebAssembly.instantiate(module, imports);

        if (instance instanceof WebAssembly.Instance) {
            return { instance, module };
        } else {
            return instance;
        }
    }

    function expectedResponseType(type) {
        switch (type) {
            case 'basic': case 'cors': case 'default': return true;
        }
        return false;
    }
}

function initSync(module) {
    if (wasm !== undefined) return wasm;


    if (module !== undefined) {
        if (Object.getPrototypeOf(module) === Object.prototype) {
            ({module} = module)
        } else {
            console.warn('using deprecated parameters for `initSync()`; pass a single object instead')
        }
    }

    const imports = __wbg_get_imports();
    if (!(module instanceof WebAssembly.Module)) {
        module = new WebAssembly.Module(module);
    }
    const instance = new WebAssembly.Instance(module, imports);
    return __wbg_finalize_init(instance, module);
}

let __wbg_init_promise;
async function __wbg_init(module_or_path) {
    if (wasm !== undefined) return wasm;
    if (__wbg_init_promise === undefined) {
        __wbg_init_promise = __wbg_init_once(module_or_path);
        __wbg_init_promise.catch(() => { __wbg_init_promise = undefined; });
    }
    return __wbg_init_promise;
}

async function __wbg_init_once(module_or_path) {

    if (module_or_path !== undefined) {
        if (Object.getPrototypeOf(module_or_path) === Object.prototype) {
            ({module_or_path} = module_or_path)
        } else {
            console.warn('using deprecated parameters for the initialization function; pass a single object instead')
        }
    }

    if (module_or_path === undefined) {
        module_or_path = new URL('game_bg.wasm', import.meta.url);
    }
    const imports = __wbg_get_imports();

    if (typeof module_or_path === 'string' || (typeof Request === 'function' && module_or_path instanceof Request) || (typeof URL === 'function' && module_or_path instanceof URL)) {
        module_or_path = fetch(module_or_path);
    }

    const { instance, module } = await __wbg_load(await module_or_path, imports);

    return __wbg_finalize_init(instance, module);
}

export { initSync, __wbg_init as default };
